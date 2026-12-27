import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth, useClerk, useUser } from "@clerk/clerk-react";
import {
  ArrowLeft,
  Star,
  Heart,
  Award,
  Users,
  Stethoscope,
  MapPin,
  GraduationCap,
  IndianRupee,
  FileText,
  Calendar,
  Clock,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Toast from "../components/Toast";
import { doctorDetailStyles } from "../assets/dummyStyles";
import {
  apiRequest,
  formatDateParts,
  formatINR,
  isValidPhone,
  normalizeScheduleEntries,
} from "../utils/api";
import fallbackDoctorImg from "../assets/HD1.png";

export default function DoctorDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  const clerk = useClerk();

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");

  const [patientName, setPatientName] = useState("");
  const [mobile, setMobile] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("Prefer not to say");
  const [paymentMethod, setPaymentMethod] = useState("Cash");

  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "success" });

  useEffect(() => {
    if (user && !patientName) {
      setPatientName(user.fullName || `${user.firstName || ""} ${user.lastName || ""}`.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const fetchDoctor = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest(`/api/doctors/${id}`);
      const doc = res?.data || null;
      setDoctor(doc);
      const entries = normalizeScheduleEntries(doc?.schedule);
      if (entries.length > 0) {
        setSelectedDate(entries[0][0]);
        setSelectedTime("");
      }
    } catch (err) {
      setError(err.message || "Failed to load doctor details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const scheduleEntries = useMemo(
    () => normalizeScheduleEntries(doctor?.schedule),
    [doctor]
  );

  const slotsForSelectedDate = useMemo(() => {
    const entry = scheduleEntries.find(([d]) => d === selectedDate);
    return entry ? entry[1] : [];
  }, [scheduleEntries, selectedDate]);

  const isAvailable = doctor?.availability === "Available" || doctor?.availability === true;

  const canSubmit =
    Boolean(isAvailable && selectedDate && selectedTime && patientName.trim() && isValidPhone(mobile)) &&
    !submitting;

  const handleBook = async (e) => {
    e.preventDefault();
    if (!isSignedIn) {
      setToast({ message: "Please sign in to book an appointment.", type: "error" });
      clerk.openSignIn();
      return;
    }
    if (!patientName.trim()) {
      setToast({ message: "Please enter the patient name.", type: "error" });
      return;
    }
    if (!isValidPhone(mobile)) {
      setToast({ message: "Please enter a valid mobile number (7-15 digits).", type: "error" });
      return;
    }
    if (!selectedDate || !selectedTime) {
      setToast({ message: "Please select a date and time slot.", type: "error" });
      return;
    }

    setSubmitting(true);
    try {
      const token = await getToken();
      const res = await apiRequest("/api/appointments", {
        method: "POST",
        token,
        body: {
          doctorId: doctor._id,
          patientName: patientName.trim(),
          mobile: mobile.trim(),
          age: age === "" ? "" : Number(age),
          gender,
          date: selectedDate,
          time: selectedTime,
          paymentMethod,
        },
      });

      if (res.checkoutUrl) {
        setToast({ message: "Redirecting to Stripe Checkout...", type: "success" });
        window.location.href = res.checkoutUrl;
        return;
      }

      setToast({ message: res.message || "Appointment booked successfully!", type: "success" });
      setTimeout(() => navigate("/appointments"), 1100);
    } catch (err) {
      setToast({ message: err.message || "Could not complete booking.", type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className={doctorDetailStyles.loadingContainer}>
          <div className="flex items-center gap-3 text-emerald-700">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span>Loading doctor profile...</span>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  if (error || !doctor) {
    return (
      <>
        <Navbar />
        <div className={doctorDetailStyles.errorContainer}>
          <div className={doctorDetailStyles.errorContent}>
            <p className={doctorDetailStyles.errorText}>{error || "Doctor not found."}</p>
            <Link to="/doctors" className={doctorDetailStyles.backButton}>
              <ArrowLeft className="w-5 h-5" />
              Back to Doctors
            </Link>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className={doctorDetailStyles.pageContainer}>
        <div className={doctorDetailStyles.headerContainer}>
          <div className={doctorDetailStyles.headerContent}>
            <div className={doctorDetailStyles.headerFlex}>
              <Link to="/doctors" className={doctorDetailStyles.headerBackButton}>
                <ArrowLeft className="w-4 h-4" />
                <span className={doctorDetailStyles.headerBackButtonText}>Doctors</span>
              </Link>
              <h1 className={doctorDetailStyles.headerTitle}>{doctor.name}</h1>
              <div className={doctorDetailStyles.headerRatingContainer}>
                <Star className={`w-4 h-4 ${doctorDetailStyles.headerRatingIcon}`} />
                <span className={doctorDetailStyles.headerRatingText}>
                  {Number(doctor.rating || 4.8).toFixed(1)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <main className={`${doctorDetailStyles.mainContent} ${doctorDetailStyles.visibleState}`}>
          {/* Profile Card */}
          <div className={doctorDetailStyles.profileCard}>
            <div className={doctorDetailStyles.profileGrid}>
              <div className={doctorDetailStyles.leftColumn}>
                <div className={doctorDetailStyles.avatarContainer}>
                  <div className={doctorDetailStyles.avatarGlow} />
                  <img
                    src={doctor.imageUrl || fallbackDoctorImg}
                    alt={doctor.name}
                    onError={(e) => {
                      e.currentTarget.src = fallbackDoctorImg;
                    }}
                    className={doctorDetailStyles.avatarImage}
                  />
                </div>
                <div className={doctorDetailStyles.statsGrid}>
                  <div className={doctorDetailStyles.statBox}>
                    <Heart className={`${doctorDetailStyles.statIcon} ${doctorDetailStyles.heartIcon}`} />
                    <div className={doctorDetailStyles.statValue}>{doctor.success || "98%"}</div>
                    <div className={doctorDetailStyles.statLabel}>Success</div>
                  </div>
                  <div className={doctorDetailStyles.statBox}>
                    <Award className={`${doctorDetailStyles.statIcon} ${doctorDetailStyles.awardIcon}`} />
                    <div className={doctorDetailStyles.statValue}>{doctor.experience || "N/A"}</div>
                    <div className={doctorDetailStyles.statLabel}>Experience</div>
                  </div>
                  <div className={doctorDetailStyles.statBox}>
                    <Users className={`${doctorDetailStyles.statIcon} ${doctorDetailStyles.usersIcon}`} />
                    <div className={doctorDetailStyles.statValue}>{doctor.patients || "500+"}</div>
                    <div className={doctorDetailStyles.statLabel}>Patients</div>
                  </div>
                </div>
              </div>

              <div className={doctorDetailStyles.rightColumn}>
                <h2 className={doctorDetailStyles.doctorName}>{doctor.name}</h2>
                <div className="flex flex-wrap items-center gap-3">
                  <span className={doctorDetailStyles.specializationBadge}>
                    <Stethoscope className={doctorDetailStyles.badgeIcon} />
                    {doctor.specialization || "General Physician"}
                  </span>
                  {!isAvailable && (
                    <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-semibold">
                      Currently Unavailable
                    </span>
                  )}
                </div>

                <div className={doctorDetailStyles.infoGrid}>
                  <div className={doctorDetailStyles.infoItem}>
                    <GraduationCap className={doctorDetailStyles.infoIcon} />
                    <div>
                      <div className={doctorDetailStyles.infoLabel}>Qualifications</div>
                      <div className={doctorDetailStyles.infoValue}>{doctor.qualifications || "MBBS, MD"}</div>
                    </div>
                  </div>
                  <div className={doctorDetailStyles.infoItem}>
                    <MapPin className={doctorDetailStyles.infoIcon} />
                    <div>
                      <div className={doctorDetailStyles.infoLabel}>Location</div>
                      <div className={doctorDetailStyles.infoValue}>{doctor.location || "MediCare Main Clinic"}</div>
                    </div>
                  </div>
                  <div className={doctorDetailStyles.infoItem}>
                    <IndianRupee className={doctorDetailStyles.infoIcon} />
                    <div>
                      <div className={doctorDetailStyles.infoLabel}>Consultation Fee</div>
                      <div className={doctorDetailStyles.feeValue}>{formatINR(doctor.fee)}</div>
                    </div>
                  </div>
                </div>

                <div className={doctorDetailStyles.aboutContainer}>
                  <div className={doctorDetailStyles.aboutHeader}>
                    <FileText className={doctorDetailStyles.aboutIcon} />
                    <h3 className={doctorDetailStyles.aboutTitle}>About Doctor</h3>
                  </div>
                  <p className={doctorDetailStyles.aboutText}>
                    {doctor.about || "Dedicated specialist committed to patient-centered healthcare and modern diagnostics."}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Appointment Booking Card */}
          <form onSubmit={handleBook} className={doctorDetailStyles.appointmentContainer}>
            <div className={doctorDetailStyles.appointmentContent}>
              <div className={doctorDetailStyles.appointmentHeader}>
                <Calendar className={doctorDetailStyles.appointmentIcon} />
                <h2 className={doctorDetailStyles.appointmentTitle}>Book Your Appointment</h2>
              </div>

              <div className={doctorDetailStyles.appointmentGrid}>
                <div className={doctorDetailStyles.dateSection}>
                  <h3 className={doctorDetailStyles.dateTitle}>
                    <Calendar className={doctorDetailStyles.dateTitleIcon} />
                    Select Date
                  </h3>

                  {scheduleEntries.length === 0 ? (
                    <p className={doctorDetailStyles.noSlotsMessage}>
                      No schedule dates have been published by this doctor yet.
                    </p>
                  ) : (
                    <div className={doctorDetailStyles.dateScrollContainer}>
                      <div className={doctorDetailStyles.dateButtonsContainer}>
                        {scheduleEntries.map(([dateKey]) => {
                          const parts = formatDateParts(dateKey);
                          const isSelected = selectedDate === dateKey;
                          return (
                            <button
                              type="button"
                              key={dateKey}
                              onClick={() => {
                                setSelectedDate(dateKey);
                                setSelectedTime("");
                              }}
                              className={`${doctorDetailStyles.dateButton} ${
                                isSelected
                                  ? doctorDetailStyles.dateButtonSelected
                                  : doctorDetailStyles.dateButtonUnselected
                              }`}
                            >
                              <div className={doctorDetailStyles.dateContent}>
                                <div className={doctorDetailStyles.dateWeekday}>{parts.weekday}</div>
                                <div className={doctorDetailStyles.dateDay}>{parts.day}</div>
                                <div className={doctorDetailStyles.dateMonth}>{parts.month}</div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className={doctorDetailStyles.patientForm}>
                    <h3 className={doctorDetailStyles.patientFormTitle}>Patient Details</h3>
                    <div className={doctorDetailStyles.patientFormGrid}>
                      <input
                        type="text"
                        placeholder="Patient Full Name *"
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        className={doctorDetailStyles.formInput}
                        required
                      />
                      <input
                        type="tel"
                        placeholder="Mobile Number *"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        className={doctorDetailStyles.formInput}
                        required
                      />
                      <input
                        type="number"
                        min="0"
                        max="130"
                        placeholder="Age"
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className={doctorDetailStyles.formInput}
                      />
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className={doctorDetailStyles.formSelect}
                      >
                        <option>Male</option>
                        <option>Female</option>
                        <option>Other</option>
                        <option>Prefer not to say</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className={doctorDetailStyles.timeSlotsSection}>
                  <h3 className={doctorDetailStyles.timeSlotsTitle}>
                    <Clock className={doctorDetailStyles.timeSlotsIcon} />
                    Select Time Slot
                  </h3>

                  {slotsForSelectedDate.length === 0 ? (
                    <p className={doctorDetailStyles.noSlotsMessage}>
                      {selectedDate ? "No slots available for this date." : "Pick a date to see available slots."}
                    </p>
                  ) : (
                    <div className={doctorDetailStyles.timeSlotsContainer}>
                      {slotsForSelectedDate.map((slot) => {
                        const isSelected = selectedTime === slot;
                        return (
                          <button
                            type="button"
                            key={slot}
                            onClick={() => setSelectedTime(slot)}
                            className={`${doctorDetailStyles.timeSlotButton} ${
                              isSelected
                                ? doctorDetailStyles.timeSlotButtonSelected
                                : doctorDetailStyles.timeSlotButtonUnselected
                            } cursor-pointer`}
                          >
                            <span className={doctorDetailStyles.timeSlotContent}>
                              <Clock className={doctorDetailStyles.timeSlotIcon} />
                              {slot}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className={doctorDetailStyles.summaryContainer}>
                    <div className={doctorDetailStyles.summaryItem}>
                      <div className={doctorDetailStyles.summaryRow}>
                        <span className={doctorDetailStyles.summaryLabel}>Doctor</span>
                        <span className={doctorDetailStyles.summaryValue}>{doctor.name}</span>
                      </div>
                      <div className={doctorDetailStyles.summaryRow}>
                        <span className={doctorDetailStyles.summaryLabel}>Date</span>
                        <span className={doctorDetailStyles.summaryValue}>
                          {selectedDate ? formatDateParts(selectedDate).full : "—"}
                        </span>
                      </div>
                      <div className={doctorDetailStyles.summaryRow}>
                        <span className={doctorDetailStyles.summaryLabel}>Time</span>
                        <span className={doctorDetailStyles.summaryValue}>{selectedTime || "—"}</span>
                      </div>
                      <div className={doctorDetailStyles.summaryRow}>
                        <span className={doctorDetailStyles.summaryLabel}>Consultation Fee</span>
                        <span className={doctorDetailStyles.feeDisplay}>{formatINR(doctor.fee)}</span>
                      </div>
                    </div>

                    <div className={doctorDetailStyles.paymentContainer}>
                      <span className={doctorDetailStyles.paymentLabel}>Payment:</span>
                      <div className={doctorDetailStyles.paymentOptions}>
                        {["Cash", "Online"].map((method) => (
                          <label
                            key={method}
                            className={`${doctorDetailStyles.paymentOption} ${
                              paymentMethod === method
                                ? doctorDetailStyles.paymentOptionSelected
                                : doctorDetailStyles.paymentOptionUnselected
                            }`}
                          >
                            <input
                              type="radio"
                              name="paymentMethod"
                              value={method}
                              checked={paymentMethod === method}
                              onChange={() => setPaymentMethod(method)}
                              className={doctorDetailStyles.paymentRadio}
                            />
                            {method === "Online" ? "Online (Stripe)" : "Cash at Clinic"}
                          </label>
                        ))}
                      </div>
                    </div>

                    {!isSignedIn && (
                      <p className="text-xs text-amber-700 mb-3">
                        You will be prompted to sign in before confirming your booking.
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={!isAvailable || submitting || (!canSubmit && isSignedIn)}
                      className={`${doctorDetailStyles.bookingButton} ${
                        isAvailable && !submitting && (canSubmit || !isSignedIn)
                          ? doctorDetailStyles.bookingButtonEnabled
                          : doctorDetailStyles.bookingButtonDisabled
                      }`}
                    >
                      <span className={doctorDetailStyles.bookingButtonContent}>
                        {submitting ? (
                          <>
                            <Loader2 className={`${doctorDetailStyles.bookingIcon} animate-spin`} />
                            Processing...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className={doctorDetailStyles.bookingIcon} />
                            {paymentMethod === "Online" ? "Proceed to Payment" : "Confirm Booking"}
                          </>
                        )}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </main>
      </div>
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />
      <Footer />
    </>
  );
}
