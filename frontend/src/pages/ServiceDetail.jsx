import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth, useClerk, useUser } from "@clerk/clerk-react";
import {
  ArrowLeft,
  Info,
  IndianRupee,
  Clock,
  CheckCircle2,
  User,
  Loader2,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Toast from "../components/Toast";
import { serviceDetailStyles } from "../assets/dummyStyles";
import {
  apiRequest,
  formatDateParts,
  formatINR,
  isValidPhone,
  normalizeScheduleEntries,
} from "../utils/api";
import fallbackServiceImg from "../assets/S1.png";

export default function ServiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  const clerk = useClerk();

  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [patientName, setPatientName] = useState("");
  const [mobile, setMobile] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("Prefer not to say");
  const [email, setEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");

  const [formError, setFormError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "success" });

  useEffect(() => {
    if (user) {
      if (!patientName) {
        setPatientName(user.fullName || `${user.firstName || ""} ${user.lastName || ""}`.trim());
      }
      if (!email && user.primaryEmailAddress?.emailAddress) {
        setEmail(user.primaryEmailAddress.emailAddress);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    const fetchService = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await apiRequest(`/api/services/${id}`);
        const svc = res?.data || null;
        setService(svc);
        const entries = normalizeScheduleEntries(svc?.slots);
        if (entries.length > 0) {
          setSelectedDate(entries[0][0]);
        }
      } catch (err) {
        setError(err.message || "Failed to load service details.");
      } finally {
        setLoading(false);
      }
    };
    fetchService();
  }, [id]);

  const slotEntries = useMemo(() => normalizeScheduleEntries(service?.slots), [service]);
  const timesForDate = useMemo(() => {
    const found = slotEntries.find(([d]) => d === selectedDate);
    return found ? found[1] : [];
  }, [slotEntries, selectedDate]);

  const isAvailable = service?.available !== false;
  const isValid = Boolean(
    isAvailable &&
      selectedDate &&
      selectedTime &&
      patientName.trim() &&
      isValidPhone(mobile)
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSuccessMsg("");

    if (!isSignedIn) {
      setFormError("Please sign in to book this service.");
      clerk.openSignIn();
      return;
    }
    if (!patientName.trim() || !isValidPhone(mobile)) {
      setFormError("Please enter a valid patient name and mobile number.");
      return;
    }
    if (!selectedDate || !selectedTime) {
      setFormError("Please pick a date and time slot.");
      return;
    }

    setSubmitting(true);
    try {
      const token = await getToken();
      const res = await apiRequest("/api/service-appointments", {
        method: "POST",
        token,
        body: {
          serviceId: service._id,
          patientName: patientName.trim(),
          mobile: mobile.trim(),
          age: age === "" ? "" : Number(age),
          gender,
          email: email.trim(),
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

      setSuccessMsg(res.message || "Service booked successfully!");
      setToast({ message: res.message || "Service booked successfully!", type: "success" });
      setTimeout(() => navigate("/appointments"), 1100);
    } catch (err) {
      setFormError(err.message || "Failed to book service.");
      setToast({ message: err.message || "Failed to book service.", type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className={serviceDetailStyles.loadingContainer}>
          <div className={serviceDetailStyles.loadingCard}>
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-emerald-600 mb-3" />
            <p className={serviceDetailStyles.loadingText}>Loading service...</p>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  if (error || !service) {
    return (
      <>
        <Navbar />
        <div className={serviceDetailStyles.loadingContainer}>
          <div className={serviceDetailStyles.loadingCard}>
            <h2 className={serviceDetailStyles.loadingTitle}>Service Unavailable</h2>
            <p className={serviceDetailStyles.loadingText}>{error || "Service not found."}</p>
            <Link to="/services" className={serviceDetailStyles.backToServices}>
              Back to Services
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
      <div className={serviceDetailStyles.pageContainer}>
        <div className={serviceDetailStyles.navBar}>
          <div className={serviceDetailStyles.navContainer}>
            <Link to="/services" className={serviceDetailStyles.backButton}>
              <ArrowLeft className="w-4 h-4" />
              Back to Services
            </Link>
          </div>
        </div>

        <form onSubmit={handleSubmit} className={serviceDetailStyles.mainGrid}>
          {/* Left column: Image + Form */}
          <div className={serviceDetailStyles.leftColumn}>
            <div className={serviceDetailStyles.imageContainer}>
              <img
                src={service.imageUrl || fallbackServiceImg}
                alt={service.name}
                onError={(e) => {
                  e.currentTarget.src = fallbackServiceImg;
                }}
                className={serviceDetailStyles.image}
              />
            </div>

            <div className={serviceDetailStyles.detailsContainer}>
              <h2 className={serviceDetailStyles.detailsTitle}>
                <User className="w-5 h-5" />
                Patient Details
              </h2>

              <div className={serviceDetailStyles.detailsGrid}>
                <input
                  type="text"
                  placeholder="Patient Full Name *"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className={serviceDetailStyles.input}
                  required
                />
                <input
                  type="tel"
                  placeholder="Mobile Number *"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className={
                    mobile && !isValidPhone(mobile)
                      ? serviceDetailStyles.invalidInput
                      : serviceDetailStyles.input
                  }
                  required
                />
                <input
                  type="number"
                  min="0"
                  max="130"
                  placeholder="Age"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className={serviceDetailStyles.input}
                />
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className={serviceDetailStyles.input}
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                  <option>Prefer not to say</option>
                </select>
                <input
                  type="email"
                  placeholder="Email Address (optional)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={serviceDetailStyles.emailInput}
                />
              </div>

              <div className="mt-5">
                <span className={serviceDetailStyles.paymentLabel}>Payment Method</span>
                <div className={serviceDetailStyles.paymentOptions}>
                  {["Cash", "Online"].map((method) => (
                    <label
                      key={method}
                      className={serviceDetailStyles.paymentOption(paymentMethod === method)}
                    >
                      <input
                        type="radio"
                        name="servicePaymentMethod"
                        value={method}
                        checked={paymentMethod === method}
                        onChange={() => setPaymentMethod(method)}
                        className={serviceDetailStyles.paymentInput}
                      />
                      {method === "Online" ? "Online (Stripe)" : "Cash at Center"}
                    </label>
                  ))}
                </div>
              </div>

              <div className={serviceDetailStyles.dateSection}>
                <h3 className={serviceDetailStyles.dateTitle}>Select Date</h3>
                {slotEntries.length === 0 ? (
                  <p className={serviceDetailStyles.noSlotsMessage}>
                    No dates available for this service yet.
                  </p>
                ) : (
                  <div className={serviceDetailStyles.dateScrollContainer}>
                    <div className={serviceDetailStyles.dateButtonsContainer}>
                      {slotEntries.map(([dateKey]) => (
                        <button
                          type="button"
                          key={dateKey}
                          onClick={() => {
                            setSelectedDate(dateKey);
                            setSelectedTime("");
                          }}
                          className={serviceDetailStyles.dateButton(selectedDate === dateKey)}
                        >
                          {formatDateParts(dateKey).full}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className={serviceDetailStyles.timeSection}>
                <h3 className={serviceDetailStyles.timeTitle}>Select Time Slot</h3>
                {timesForDate.length === 0 ? (
                  <p className={serviceDetailStyles.noSlotsMessage}>
                    {selectedDate ? "No time slots for this date." : "Choose a date first."}
                  </p>
                ) : (
                  <div className={serviceDetailStyles.timeScrollContainer}>
                    <div className={serviceDetailStyles.timeButtonsContainer}>
                      {timesForDate.map((slot) => (
                        <button
                          type="button"
                          key={slot}
                          onClick={() => setSelectedTime(slot)}
                          className={serviceDetailStyles.timeButton(selectedTime === slot)}
                        >
                          <Clock className="w-4 h-4" />
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6">
                {formError && <p className={serviceDetailStyles.errorMessage}>{formError}</p>}
                {successMsg && <p className={serviceDetailStyles.successMessage}>{successMsg}</p>}
                <button
                  type="submit"
                  disabled={!isAvailable || submitting || (!isValid && isSignedIn)}
                  className={serviceDetailStyles.submitButton(
                    isAvailable && (isValid || !isSignedIn),
                    submitting
                  )}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      {paymentMethod === "Online" ? "Proceed to Payment" : "Confirm Service Booking"}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Right column: Info + Summary */}
          <div className={serviceDetailStyles.rightColumn}>
            <h1 className={serviceDetailStyles.serviceName}>{service.name}</h1>

            <div className={serviceDetailStyles.aboutContainer}>
              <h2 className={serviceDetailStyles.aboutTitle}>
                <Info className="w-5 h-5 text-emerald-700" />
                About This Service
              </h2>
              <p className={serviceDetailStyles.aboutText}>
                {service.about || service.shortDescription || "Professional diagnostic and healthcare service performed by certified staff."}
              </p>
            </div>

            <div className={serviceDetailStyles.priceContainer}>
              <IndianRupee className="w-5 h-5 text-emerald-700" />
              <span className={serviceDetailStyles.priceText}>{formatINR(service.price)}</span>
            </div>

            {Array.isArray(service.instructions) && service.instructions.length > 0 && (
              <div className={serviceDetailStyles.instructionsContainer}>
                <h3 className={serviceDetailStyles.instructionsTitle}>Preparation Instructions</h3>
                <ul className={serviceDetailStyles.instructionsList}>
                  {service.instructions.map((inst, idx) => (
                    <li key={idx}>{inst}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className={serviceDetailStyles.summaryContainer}>
              <h3 className={serviceDetailStyles.summaryTitle}>Booking Summary</h3>
              <div className={serviceDetailStyles.summaryContent}>
                <p className={serviceDetailStyles.summaryItem}>
                  <strong>Service:</strong> {service.name}
                </p>
                <p className={serviceDetailStyles.summaryItem}>
                  <strong>Date:</strong> {selectedDate ? formatDateParts(selectedDate).full : "—"}
                </p>
                <p className={serviceDetailStyles.summaryItem}>
                  <strong>Time:</strong> {selectedTime || "—"}
                </p>
                <p className={serviceDetailStyles.summaryItem}>
                  <strong>Payment:</strong> {paymentMethod}
                </p>
                <p className={serviceDetailStyles.summaryItem}>
                  <strong>Total:</strong> {formatINR(service.price)}
                </p>
              </div>
            </div>
          </div>
        </form>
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
