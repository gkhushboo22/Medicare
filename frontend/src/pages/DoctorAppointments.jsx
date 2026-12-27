import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, Calendar, Phone } from "lucide-react";
import DoctorNavbar from "../components/DoctorNavbar";
import Toast from "../components/Toast";
import { listPageStyles } from "../assets/dummyStyles";
import { apiRequest, formatDateParts, formatINR, normalizeScheduleEntries } from "../utils/api";
import { clearDoctorSession, getDoctorToken } from "../utils/doctorAuth";

const STATUS_OPTIONS = ["Pending", "Confirmed", "Completed", "Canceled", "Rescheduled"];

function badgeClass(status) {
  switch (status) {
    case "Completed":
      return `${listPageStyles.statusBadgeBase} ${listPageStyles.statusBadgeComplete}`;
    case "Canceled":
      return `${listPageStyles.statusBadgeBase} ${listPageStyles.statusBadgeCancelled}`;
    case "Confirmed":
      return `${listPageStyles.statusBadgeBase} ${listPageStyles.statusBadgeConfirmed}`;
    case "Rescheduled":
      return `${listPageStyles.statusBadgeBase} ${listPageStyles.statusBadgeRescheduled}`;
    default:
      return `${listPageStyles.statusBadgeBase} ${listPageStyles.statusBadgePending}`;
  }
}

export default function DoctorAppointments() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  const [rescheduleId, setRescheduleId] = useState("");
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");

  const fetchAppointments = async () => {
    setLoading(true);
    setError("");
    try {
      const token = getDoctorToken();
      const params = new URLSearchParams();
      if (statusFilter && statusFilter !== "All") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());
      const res = await apiRequest(`/api/appointments/doctor?${params.toString()}`, { token });
      setAppointments(res?.appointments || []);
    } catch (err) {
      if (err.status === 401) {
        clearDoctorSession();
        navigate("/doctor-admin/login", { replace: true });
        return;
      }
      setError(err.message || "Failed to load appointments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchAppointments(), 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, search]);

  const handleStatusChange = async (id, nextStatus) => {
    setBusyId(id);
    try {
      const token = getDoctorToken();
      await apiRequest(`/api/appointments/${id}/status`, {
        method: "PATCH",
        token,
        body: { status: nextStatus },
      });
      setToast({ message: `Appointment marked ${nextStatus}.`, type: "success" });
      await fetchAppointments();
    } catch (err) {
      setToast({ message: err.message || "Failed to update status.", type: "error" });
    } finally {
      setBusyId("");
    }
  };

  const openReschedule = (appt) => {
    const entries = normalizeScheduleEntries(appt.doctorId?.schedule);
    setRescheduleId(appt._id);
    setNewDate(entries[0]?.[0] || appt.date || "");
    setNewTime(entries[0]?.[1]?.[0] || appt.time || "");
  };

  const saveReschedule = async (appt) => {
    if (!newDate || !newTime) {
      setToast({ message: "Select a valid date and time.", type: "error" });
      return;
    }
    setBusyId(appt._id);
    try {
      const token = getDoctorToken();
      await apiRequest(`/api/appointments/${appt._id}/reschedule`, {
        method: "POST",
        token,
        body: { date: newDate, time: newTime },
      });
      setToast({ message: "Appointment rescheduled.", type: "success" });
      setRescheduleId("");
      await fetchAppointments();
    } catch (err) {
      setToast({ message: err.message || "Could not reschedule.", type: "error" });
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className={listPageStyles.pageContainer}>
      <DoctorNavbar />

      <main className={listPageStyles.contentWrapper}>
        <div className={listPageStyles.headerContainer}>
          <div>
            <h1 className={listPageStyles.headerTitle}>Patient Appointments</h1>
            <p className={listPageStyles.headerSubtitle}>
              Search, filter, update status, or reschedule your bookings.
            </p>
          </div>

          <div className={listPageStyles.searchFilterContainer}>
            <div className={listPageStyles.searchContainer}>
              <span className={listPageStyles.searchIconContainer}>
                <Search className={listPageStyles.searchIcon} />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by patient name or mobile..."
                className={listPageStyles.searchInput}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className={listPageStyles.clearSearchButton}
                >
                  <X className={listPageStyles.clearSearchIcon} />
                </button>
              )}
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={listPageStyles.statusFilter}
            >
              <option value="All">All Statuses</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className={listPageStyles.loadingContainer}>Loading appointments...</div>
        ) : error ? (
          <div className={listPageStyles.errorContainer}>{error}</div>
        ) : appointments.length === 0 ? (
          <div className={listPageStyles.loadingContainer}>No appointments found.</div>
        ) : (
          <div className={listPageStyles.appointmentsGrid}>
            {appointments.map((appt) => {
              const initial = (appt.patientName || "P").charAt(0).toUpperCase();
              const isCompleted = appt.status === "Completed";
              const isCanceled = appt.status === "Canceled";
              const scheduleEntries = normalizeScheduleEntries(appt.doctorId?.schedule);
              const timesForNewDate =
                scheduleEntries.find(([d]) => d === newDate)?.[1] || [];

              return (
                <div key={appt._id} className={listPageStyles.appointmentCard}>
                  <div>
                    <div className={listPageStyles.cardHeader}>
                      <div className={listPageStyles.cardAvatar}>
                        <span className={listPageStyles.cardAvatarFallback}>{initial}</span>
                      </div>
                      <div className={listPageStyles.cardContent}>
                        <h2 className={listPageStyles.cardPatientName}>{appt.patientName}</h2>
                        <p className={listPageStyles.cardPatientInfo}>
                          {appt.age ? `${appt.age} yrs` : "Age N/A"}{" "}
                          {appt.gender ? `• ${appt.gender}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className={listPageStyles.dateTimeSection}>
                      <div className={listPageStyles.dateTimeContainer}>
                        <Calendar className={listPageStyles.calendarIcon} />
                        <span className={listPageStyles.dateText}>
                          {formatDateParts(appt.date).full} • {appt.time}
                        </span>
                      </div>
                      {appt.status === "Rescheduled" && appt.rescheduledTo?.date && (
                        <p className="text-xs text-indigo-700">
                          New: {formatDateParts(appt.rescheduledTo.date).full} •{" "}
                          {appt.rescheduledTo.time}
                        </p>
                      )}
                      <div className="flex items-center justify-between w-full">
                        <span className={listPageStyles.feeText}>{formatINR(appt.fees)}</span>
                        <span className="text-xs text-emerald-700">
                          {appt.payment?.method} ({appt.payment?.status})
                        </span>
                      </div>
                    </div>

                    <div className={listPageStyles.contactStatusSection}>
                      <div className={listPageStyles.phoneContainer}>
                        <Phone className={listPageStyles.phoneIcon} />
                        <span className={listPageStyles.phoneNumber}>{appt.mobile}</span>
                      </div>
                      <div className={listPageStyles.statusContainer}>
                        <span className={badgeClass(appt.status)}>{appt.status}</span>
                        <select
                          value={appt.status}
                          disabled={isCompleted || busyId === appt._id}
                          onChange={(e) => handleStatusChange(appt._id, e.target.value)}
                          className={`${listPageStyles.statusSelect} ${
                            isCompleted
                              ? listPageStyles.statusSelectDisabled
                              : listPageStyles.statusSelectEnabled
                          }`}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className={listPageStyles.rescheduleContainer}>
                    {rescheduleId === appt._id ? (
                      <div className={listPageStyles.rescheduleForm}>
                        <select
                          value={newDate}
                          onChange={(e) => {
                            const d = e.target.value;
                            setNewDate(d);
                            const slots = scheduleEntries.find(([k]) => k === d)?.[1] || [];
                            setNewTime(slots[0] || "");
                          }}
                          className={listPageStyles.dateInput}
                        >
                          {scheduleEntries.map(([d]) => (
                            <option key={d} value={d}>
                              {formatDateParts(d).full}
                            </option>
                          ))}
                        </select>
                        <select
                          value={newTime}
                          onChange={(e) => setNewTime(e.target.value)}
                          className={listPageStyles.timeInput}
                        >
                          {timesForNewDate.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                        <div className={listPageStyles.rescheduleButtons}>
                          <button
                            type="button"
                            disabled={busyId === appt._id}
                            onClick={() => saveReschedule(appt)}
                            className={`${listPageStyles.saveButton} cursor-pointer`}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setRescheduleId("")}
                            className={`${listPageStyles.cancelButton} cursor-pointer`}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isCompleted || isCanceled || scheduleEntries.length === 0}
                        onClick={() => openReschedule(appt)}
                        className={`${listPageStyles.rescheduleButton} ${
                          isCompleted || isCanceled || scheduleEntries.length === 0
                            ? listPageStyles.rescheduleButtonDisabled
                            : listPageStyles.rescheduleButtonEnabled
                        } cursor-pointer`}
                      >
                        Reschedule
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />
    </div>
  );
}
