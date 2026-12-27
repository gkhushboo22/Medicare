import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  IndianRupee,
  Calendar,
  RefreshCw,
  Phone,
  Loader2,
} from "lucide-react";
import DoctorNavbar from "../components/DoctorNavbar";
import Toast from "../components/Toast";
import { dashboardStyles } from "../assets/dummyStyles";
import { apiRequest, formatDateParts, formatINR } from "../utils/api";
import { clearDoctorSession, getDoctorToken, getStoredDoctor } from "../utils/doctorAuth";

const STATUS_OPTIONS = ["Pending", "Confirmed", "Completed", "Canceled", "Rescheduled"];

function statusBadgeClass(status) {
  switch (status) {
    case "Completed":
      return `${dashboardStyles.statusBadgeBase} ${dashboardStyles.statusBadgeComplete}`;
    case "Canceled":
      return `${dashboardStyles.statusBadgeBase} ${dashboardStyles.statusBadgeCancelled}`;
    case "Confirmed":
      return `${dashboardStyles.statusBadgeBase} ${dashboardStyles.statusBadgeConfirmed}`;
    case "Rescheduled":
      return `${dashboardStyles.statusBadgeBase} ${dashboardStyles.statusBadgeRescheduled}`;
    default:
      return `${dashboardStyles.statusBadgeBase} ${dashboardStyles.statusBadgePending}`;
  }
}

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const doctor = getStoredDoctor();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const token = getDoctorToken();
      const res = await apiRequest("/api/appointments/stats", { token });
      setStats(res?.stats || {});
      setRecent(res?.recent || []);
    } catch (err) {
      if (err.status === 401) {
        clearDoctorSession();
        navigate("/doctor-admin/login", { replace: true });
        return;
      }
      setError(err.message || "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      loadDashboard();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStatusChange = async (id, nextStatus) => {
    setBusyId(id);
    try {
      const token = getDoctorToken();
      await apiRequest(`/api/appointments/${id}/status`, {
        method: "PATCH",
        token,
        body: { status: nextStatus },
      });
      setToast({ message: `Status updated to ${nextStatus}.`, type: "success" });
      await loadDashboard();
    } catch (err) {
      setToast({ message: err.message || "Failed to update status.", type: "error" });
    } finally {
      setBusyId("");
    }
  };

  const statCards = [
    {
      title: "Total Appointments",
      value: stats?.total ?? 0,
      Icon: Users,
      top: dashboardStyles.accentTopEmerald,
      bottom: dashboardStyles.accentBottomEmerald,
    },
    {
      title: "Pending",
      value: stats?.pending ?? 0,
      Icon: Clock,
      top: dashboardStyles.accentTopAmber,
      bottom: dashboardStyles.accentBottomAmber,
    },
    {
      title: "Completed",
      value: stats?.completed ?? 0,
      Icon: CheckCircle2,
      top: dashboardStyles.accentTopEmeraldLight,
      bottom: dashboardStyles.accentBottomEmerald,
    },
    {
      title: "Earnings",
      value: formatINR(stats?.earnings ?? 0),
      Icon: IndianRupee,
      top: dashboardStyles.accentTopEmerald,
      bottom: dashboardStyles.accentBottomEmerald,
    },
    {
      title: "Confirmed",
      value: stats?.confirmed ?? 0,
      Icon: CheckCircle2,
      top: dashboardStyles.accentTopEmeraldLight,
      bottom: dashboardStyles.accentBottomEmerald,
    },
    {
      title: "Canceled",
      value: stats?.canceled ?? 0,
      Icon: XCircle,
      top: dashboardStyles.accentTopRose,
      bottom: dashboardStyles.accentBottomRose,
    },
    {
      title: "Paid Online",
      value: stats?.paid ?? 0,
      Icon: IndianRupee,
      top: dashboardStyles.accentTopEmeraldLight,
      bottom: dashboardStyles.accentBottomEmerald,
    },
    {
      title: "Today's Visits",
      value: stats?.todayCount ?? 0,
      Icon: Calendar,
      top: dashboardStyles.accentTopAmber,
      bottom: dashboardStyles.accentBottomAmber,
    },
  ];

  return (
    <div className={dashboardStyles.pageContainer}>
      <DoctorNavbar />

      <main className={dashboardStyles.contentWrapper}>
        <div className={dashboardStyles.headerContainer}>
          <div>
            <h1 className={dashboardStyles.headerTitle}>
              {doctor?.name ? `Dr. ${doctor.name.replace(/^Dr\.?\s*/i, "")}` : "Doctor Dashboard"}
            </h1>
            <p className={dashboardStyles.headerSubtitle}>
              Overview of your appointments, earnings, and recent patient bookings.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={loadDashboard}
              className={`${dashboardStyles.refreshButton} inline-flex items-center gap-2 cursor-pointer`}
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="text-center py-4 mb-4 text-rose-600 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-16 text-emerald-700">
            <Loader2 className="w-7 h-7 animate-spin" />
          </div>
        ) : (
          <>
            <div className={dashboardStyles.statsGrid}>
              {statCards.map(({ title, value, Icon, top, bottom }) => (
                <div key={title} className={dashboardStyles.statCard}>
                  <div className={dashboardStyles.statContent}>
                    <div className={dashboardStyles.statTextContainer}>
                      <div className={dashboardStyles.statTitle}>{title}</div>
                      <div className={dashboardStyles.statValue}>{value}</div>
                    </div>
                    <div className={`${dashboardStyles.statIconContainer} ${top} ${bottom}`}>
                      <Icon className={dashboardStyles.statIcon} />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <section className={dashboardStyles.appointmentsContainer}>
              <div className={dashboardStyles.appointmentsHeader}>
                <h2 className={dashboardStyles.appointmentsTitle}>Recent Appointments</h2>
                <Link
                  to="/doctor-admin/appointments"
                  className={dashboardStyles.appointmentsTotal}
                >
                  View all ({stats?.total ?? 0})
                </Link>
              </div>

              {recent.length === 0 ? (
                <p className="text-center py-10 text-emerald-700">
                  No appointments booked yet.
                </p>
              ) : (
                <div className={dashboardStyles.cardsGrid}>
                  {recent.map((appt) => {
                    const initial = (appt.patientName || "P").charAt(0).toUpperCase();
                    const isLocked = appt.status === "Completed";
                    return (
                      <div key={appt._id} className={dashboardStyles.appointmentCard}>
                        <div className={dashboardStyles.cardHeader}>
                          <div className={dashboardStyles.cardAvatar}>
                            <span className={dashboardStyles.cardAvatarFallback}>{initial}</span>
                          </div>
                          <div className={dashboardStyles.cardContent}>
                            <h3 className={dashboardStyles.cardPatientName}>{appt.patientName}</h3>
                            <p className={dashboardStyles.cardPatientInfo}>
                              {appt.age ? `${appt.age} yrs` : "Age N/A"}{" "}
                              {appt.gender ? `• ${appt.gender}` : ""}
                            </p>
                            <p className={dashboardStyles.cardPhoneContainer}>
                              <Phone className={dashboardStyles.cardPhoneIcon} />
                              {appt.mobile}
                            </p>
                          </div>
                        </div>

                        <div className={dashboardStyles.dateTimeContainer}>
                          <span className={dashboardStyles.dateText}>
                            {formatDateParts(appt.date).full}
                          </span>
                          <span className={dashboardStyles.timeText}>{appt.time}</span>
                        </div>

                        {appt.status === "Rescheduled" && appt.rescheduledTo?.date && (
                          <p className="text-xs text-indigo-700">
                            Rescheduled to: {formatDateParts(appt.rescheduledTo.date).full},{" "}
                            {appt.rescheduledTo.time}
                          </p>
                        )}

                        <div className={dashboardStyles.cardFooter}>
                          <div className="flex items-center justify-between w-full">
                            <span className={dashboardStyles.feeText}>{formatINR(appt.fees)}</span>
                            <span className="text-xs text-emerald-700">
                              {appt.payment?.method} ({appt.payment?.status})
                            </span>
                          </div>
                          <div className={dashboardStyles.statusContainer}>
                            <span className={statusBadgeClass(appt.status)}>{appt.status}</span>
                            <select
                              value={appt.status}
                              disabled={isLocked || busyId === appt._id}
                              onChange={(e) => handleStatusChange(appt._id, e.target.value)}
                              className={`${dashboardStyles.statusSelect} ${
                                isLocked
                                  ? dashboardStyles.statusSelectDisabled
                                  : dashboardStyles.statusSelectEnabled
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
                    );
                  })}
                </div>
              )}

              {recent.length > 0 && (
                <div className={dashboardStyles.showMoreContainer}>
                  <Link
                    to="/doctor-admin/appointments"
                    className={dashboardStyles.showMoreButton}
                  >
                    Manage All Appointments
                  </Link>
                </div>
              )}
            </section>
          </>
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
