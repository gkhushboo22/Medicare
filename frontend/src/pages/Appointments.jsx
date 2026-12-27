import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, useClerk } from "@clerk/clerk-react";
import {
  Calendar,
  Clock,
  CreditCard,
  Banknote,
  Lock,
  Loader2,
  X,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Toast from "../components/Toast";
import {
  appointmentPageStyles,
  badgeStyles,
  cardStyles,
  iconSize,
  uiHelperStyles,
} from "../assets/dummyStyles";
import {
  apiRequest,
  formatDateParts,
  formatINR,
  getStatusBadgeClass,
  normalizeScheduleEntries,
} from "../utils/api";
import fallbackDoctorImg from "../assets/HD1.png";
import fallbackServiceImg from "../assets/S1.png";

export default function Appointments() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const clerk = useClerk();

  const [doctorAppointments, setDoctorAppointments] = useState([]);
  const [serviceAppointments, setServiceAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState(null); // { type: 'doctor'|'service', item }
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");

  const fetchAll = async () => {
    if (!isSignedIn) return;
    setLoading(true);
    setError("");
    try {
      const token = await getToken();
      const [docRes, svcRes] = await Promise.all([
        apiRequest("/api/appointments/me", { token }),
        apiRequest("/api/service-appointments/me", { token }),
      ]);
      setDoctorAppointments(docRes?.appointments || []);
      setServiceAppointments(svcRes?.appointments || []);
    } catch (err) {
      setError(err.message || "Failed to load your appointments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      fetchAll();
    } else if (isLoaded && !isSignedIn) {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn]);

  const handleCancel = async (type, id) => {
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;
    setBusyId(id);
    try {
      const token = await getToken();
      const endpoint =
        type === "doctor"
          ? `/api/appointments/${id}/cancel`
          : `/api/service-appointments/${id}/cancel`;
      await apiRequest(endpoint, { method: "POST", token });
      setToast({ message: "Booking canceled successfully.", type: "success" });
      await fetchAll();
    } catch (err) {
      setToast({ message: err.message || "Failed to cancel booking.", type: "error" });
    } finally {
      setBusyId("");
    }
  };

  const openReschedule = (type, item) => {
    const scheduleObj =
      type === "doctor" ? item.doctorId?.schedule : item.serviceId?.slots;
    const entries = normalizeScheduleEntries(scheduleObj);
    setRescheduleTarget({ type, item, entries });
    setNewDate(entries[0]?.[0] || item.rescheduledTo?.date || item.date || "");
    setNewTime(entries[0]?.[1]?.[0] || "");
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget || !newDate || !newTime) {
      setToast({ message: "Please select a new date and time slot.", type: "error" });
      return;
    }
    const { type, item } = rescheduleTarget;
    setBusyId(item._id);
    try {
      const token = await getToken();
      const endpoint =
        type === "doctor"
          ? `/api/appointments/${item._id}/reschedule`
          : `/api/service-appointments/${item._id}/reschedule`;
      await apiRequest(endpoint, {
        method: "POST",
        token,
        body: { date: newDate, time: newTime },
      });
      setToast({ message: "Booking rescheduled successfully!", type: "success" });
      setRescheduleTarget(null);
      await fetchAll();
    } catch (err) {
      setToast({ message: err.message || "Failed to reschedule booking.", type: "error" });
    } finally {
      setBusyId("");
    }
  };

  const availableTimesForModal = rescheduleTarget
    ? rescheduleTarget.entries.find(([d]) => d === newDate)?.[1] || []
    : [];

  return (
    <>
      <Navbar />
      <main className={appointmentPageStyles.pageContainer}>
        <div className={appointmentPageStyles.maxWidthContainer}>
          {!isLoaded ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-7 h-7 animate-spin text-emerald-600" />
            </div>
          ) : !isSignedIn ? (
            <div className={uiHelperStyles.authGateCard}>
              <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Lock className="w-7 h-7" />
              </div>
              <h1 className="text-2xl font-bold text-emerald-900 mb-2">
                Sign In Required
              </h1>
              <p className="text-sm text-gray-600 mb-6">
                Please sign in with your patient account to view, cancel, or reschedule your appointments.
              </p>
              <button
                onClick={() => clerk.openSignIn()}
                className="px-6 py-3 rounded-full bg-linear-to-r from-emerald-500 to-green-600 text-white font-semibold shadow-md hover:shadow-lg transition cursor-pointer"
              >
                Sign In to Continue
              </button>
            </div>
          ) : (
            <>
              {error && (
                <div className="text-center mb-8">
                  <p className="text-rose-600 text-sm mb-2">{error}</p>
                  <button
                    onClick={fetchAll}
                    className="px-4 py-2 rounded-full bg-emerald-600 text-white text-sm"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Doctor Appointments */}
              <section className="mb-12">
                <h1 className={appointmentPageStyles.doctorTitle}>Doctor Appointments</h1>

                {loading ? (
                  <p className={appointmentPageStyles.loadingText}>Loading doctor appointments...</p>
                ) : doctorAppointments.length === 0 ? (
                  <div className={appointmentPageStyles.emptyStateText}>
                    <p>You have no doctor appointments yet.</p>
                    <Link
                      to="/doctors"
                      className="inline-block mt-3 px-5 py-2 rounded-full bg-emerald-600 text-white text-sm font-semibold"
                    >
                      Find a Doctor
                    </Link>
                  </div>
                ) : (
                  <div className={appointmentPageStyles.doctorGrid}>
                    {doctorAppointments.map((appt) => {
                      const img =
                        appt.doctorImage?.url || appt.doctorId?.imageUrl || fallbackDoctorImg;
                      const isOnline = appt.payment?.method === "Online";
                      const canModify =
                        appt.status !== "Completed" && appt.status !== "Canceled";
                      return (
                        <div key={appt._id} className={cardStyles.doctorCard}>
                          <div className={cardStyles.doctorImageContainer}>
                            <img
                              src={img}
                              alt={appt.doctorName}
                              onError={(e) => {
                                e.currentTarget.src = fallbackDoctorImg;
                              }}
                              className={cardStyles.image}
                            />
                          </div>
                          <h2 className={cardStyles.doctorName}>{appt.doctorName || "Doctor"}</h2>
                          <p className={cardStyles.specialization}>{appt.speciality}</p>
                          <p className={cardStyles.price}>{formatINR(appt.fees)}</p>

                          <div className={cardStyles.dateContainer}>
                            <Calendar className={iconSize.medium} />
                            <span className="text-sm">{formatDateParts(appt.date).full}</span>
                          </div>
                          <div className={cardStyles.timeContainer}>
                            <Clock className={iconSize.medium} />
                            <span className="text-sm">{appt.time}</span>
                          </div>

                          <div className={cardStyles.badgesContainer}>
                            <span
                              className={
                                isOnline
                                  ? badgeStyles.paymentBadge.online
                                  : badgeStyles.paymentBadge.cash
                              }
                            >
                              {isOnline ? (
                                <CreditCard className={iconSize.small} />
                              ) : (
                                <Banknote className={iconSize.small} />
                              )}
                              {appt.payment?.method} ({appt.payment?.status})
                            </span>
                          </div>
                          <div className="mt-2">
                            <span className={getStatusBadgeClass(appt.status, badgeStyles)}>
                              {appt.status}
                            </span>
                          </div>

                          {appt.status === "Rescheduled" && appt.rescheduledTo?.date && (
                            <p className={cardStyles.rescheduledText}>
                              Moved to:{" "}
                              <span className={cardStyles.rescheduledSpan}>
                                {formatDateParts(appt.rescheduledTo.date).full},{" "}
                                {appt.rescheduledTo.time}
                              </span>
                            </p>
                          )}

                          {canModify && (
                            <div className={uiHelperStyles.actionRow}>
                              <button
                                type="button"
                                disabled={busyId === appt._id}
                                onClick={() => openReschedule("doctor", appt)}
                                className={uiHelperStyles.rescheduleBtn}
                              >
                                Reschedule
                              </button>
                              <button
                                type="button"
                                disabled={busyId === appt._id}
                                onClick={() => handleCancel("doctor", appt._id)}
                                className={uiHelperStyles.cancelBtn}
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Service Bookings */}
              <section>
                <h2 className={appointmentPageStyles.serviceTitle}>Service Bookings</h2>

                {loading ? (
                  <p className={appointmentPageStyles.serviceLoadingText}>
                    Loading service bookings...
                  </p>
                ) : serviceAppointments.length === 0 ? (
                  <div className={appointmentPageStyles.serviceEmptyStateText}>
                    <p>You have no service bookings yet.</p>
                    <Link
                      to="/services"
                      className="inline-block mt-3 px-5 py-2 rounded-full bg-blue-600 text-white text-sm font-semibold"
                    >
                      Browse Services
                    </Link>
                  </div>
                ) : (
                  <div className={appointmentPageStyles.serviceGrid}>
                    {serviceAppointments.map((bk) => {
                      const img =
                        bk.serviceImage?.url || bk.serviceId?.imageUrl || fallbackServiceImg;
                      const isOnline = bk.payment?.method === "Online";
                      const canModify = bk.status !== "Completed" && bk.status !== "Canceled";
                      return (
                        <div key={bk._id} className={cardStyles.serviceCard}>
                          <div className={cardStyles.serviceImageContainer}>
                            <img
                              src={img}
                              alt={bk.serviceName}
                              onError={(e) => {
                                e.currentTarget.src = fallbackServiceImg;
                              }}
                              className={cardStyles.image}
                            />
                          </div>
                          <h3 className={cardStyles.serviceName}>{bk.serviceName}</h3>
                          <p className={cardStyles.price}>{formatINR(bk.price)}</p>

                          <div className={cardStyles.serviceDateContainer}>
                            <Calendar className={iconSize.medium} />
                            <span>{formatDateParts(bk.date).full}</span>
                          </div>
                          <div className={cardStyles.serviceTimeContainer}>
                            <Clock className={iconSize.medium} />
                            <span>{bk.time}</span>
                          </div>

                          <div className={cardStyles.badgesContainer}>
                            <span
                              className={
                                isOnline
                                  ? badgeStyles.paymentBadge.online
                                  : badgeStyles.paymentBadge.cash
                              }
                            >
                              {bk.payment?.method} ({bk.payment?.status})
                            </span>
                          </div>
                          <div className="mt-2 flex justify-center">
                            <span className={getStatusBadgeClass(bk.status, badgeStyles)}>
                              {bk.status}
                            </span>
                          </div>

                          {bk.status === "Rescheduled" && bk.rescheduledTo?.date && (
                            <p className={cardStyles.serviceRescheduledText}>
                              Moved to:{" "}
                              <span className={cardStyles.rescheduledSpan}>
                                {formatDateParts(bk.rescheduledTo.date).full},{" "}
                                {bk.rescheduledTo.time}
                              </span>
                            </p>
                          )}

                          {canModify && (
                            <div className={uiHelperStyles.actionRow}>
                              <button
                                type="button"
                                disabled={busyId === bk._id}
                                onClick={() => openReschedule("service", bk)}
                                className={uiHelperStyles.rescheduleBtn}
                              >
                                Reschedule
                              </button>
                              <button
                                type="button"
                                disabled={busyId === bk._id}
                                onClick={() => handleCancel("service", bk._id)}
                                className={uiHelperStyles.cancelBtn}
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </div>

        {/* Reschedule Modal */}
        {rescheduleTarget && (
          <div className={uiHelperStyles.modalOverlay}>
            <div className={uiHelperStyles.modalCard}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-emerald-900">Reschedule Booking</h3>
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(null)}
                  className="text-gray-500 hover:text-gray-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {rescheduleTarget.entries.length === 0 ? (
                <p className="text-sm text-rose-600 mb-4">
                  No available schedule slots were found for rescheduling.
                </p>
              ) : (
                <form onSubmit={handleRescheduleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-emerald-800 mb-1">
                      New Date
                    </label>
                    <select
                      value={newDate}
                      onChange={(e) => {
                        const d = e.target.value;
                        setNewDate(d);
                        const slots =
                          rescheduleTarget.entries.find(([k]) => k === d)?.[1] || [];
                        setNewTime(slots[0] || "");
                      }}
                      className="w-full px-4 py-2.5 rounded-full border border-emerald-200 bg-emerald-50/40"
                    >
                      {rescheduleTarget.entries.map(([d]) => (
                        <option key={d} value={d}>
                          {formatDateParts(d).full}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-emerald-800 mb-1">
                      New Time Slot
                    </label>
                    <select
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-full border border-emerald-200 bg-emerald-50/40"
                    >
                      {availableTimesForModal.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setRescheduleTarget(null)}
                      className="px-4 py-2 rounded-full border border-emerald-200 text-emerald-800 text-sm"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={busyId === rescheduleTarget.item._id}
                      className="px-5 py-2 rounded-full bg-emerald-600 text-white text-sm font-semibold disabled:opacity-60"
                    >
                      Save New Slot
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </main>
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />
      <Footer />
    </>
  );
}
