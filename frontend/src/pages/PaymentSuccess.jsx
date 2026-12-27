import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth, useClerk } from "@clerk/clerk-react";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { paymentPageStyles } from "../assets/dummyStyles";
import { apiRequest, formatDateParts, formatINR } from "../utils/api";

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const clerk = useClerk();

  const sessionId = searchParams.get("session_id") || "";
  const type = searchParams.get("type") === "service" ? "service" : "doctor";

  const [state, setState] = useState("verifying"); // verifying | success | error | signin
  const [message, setMessage] = useState("Verifying your payment securely with Stripe...");
  const [booking, setBooking] = useState(null);

  useEffect(() => {
    if (!isLoaded) return;
    if (!sessionId) {
      setState("error");
      setMessage("Missing payment session ID in URL.");
      return;
    }
    if (!isSignedIn) {
      setState("signin");
      setMessage("Please sign in to verify your payment status.");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const token = await getToken();
        const endpoint =
          type === "service"
            ? "/api/service-appointments/verify-payment"
            : "/api/appointments/verify-payment";
        const res = await apiRequest(endpoint, {
          method: "POST",
          token,
          body: { session_id: sessionId },
        });
        if (cancelled) return;
        setBooking(res?.appointment || null);
        setState("success");
        setMessage(res?.message || "Payment verified and booking confirmed!");
      } catch (err) {
        if (cancelled) return;
        setState("error");
        setMessage(err.message || "Unable to verify payment right now.");
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn, sessionId, type]);

  const amount = type === "service" ? booking?.price : booking?.fees;
  const title = type === "service" ? booking?.serviceName : booking?.doctorName;

  return (
    <>
      <Navbar />
      <main className={paymentPageStyles.pageContainer}>
        <div className={paymentPageStyles.card}>
          {state === "verifying" && (
            <>
              <div className={paymentPageStyles.iconWrapPending}>
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
              <h1 className={paymentPageStyles.title}>Verifying Payment</h1>
              <p className={paymentPageStyles.subtitle}>{message}</p>
            </>
          )}

          {state === "success" && (
            <>
              <div className={paymentPageStyles.iconWrapSuccess}>
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h1 className={paymentPageStyles.title}>Payment Confirmed!</h1>
              <p className={paymentPageStyles.subtitle}>{message}</p>

              {booking && (
                <div className={paymentPageStyles.detailBox}>
                  <div className={paymentPageStyles.detailRow}>
                    <span className="font-semibold">Booking</span>
                    <span>{title || "Appointment"}</span>
                  </div>
                  <div className={paymentPageStyles.detailRow}>
                    <span className="font-semibold">Date</span>
                    <span>{formatDateParts(booking.date).full}</span>
                  </div>
                  <div className={paymentPageStyles.detailRow}>
                    <span className="font-semibold">Time</span>
                    <span>{booking.time}</span>
                  </div>
                  <div className={paymentPageStyles.detailRow}>
                    <span className="font-semibold">Amount Paid</span>
                    <span>{formatINR(amount)}</span>
                  </div>
                  <div className={paymentPageStyles.detailRow}>
                    <span className="font-semibold">Status</span>
                    <span>{booking.status}</span>
                  </div>
                </div>
              )}

              <div className={paymentPageStyles.actions}>
                <Link to="/appointments" className={paymentPageStyles.primaryBtn}>
                  View My Appointments
                </Link>
                <Link to="/" className={paymentPageStyles.secondaryBtn}>
                  Back to Home
                </Link>
              </div>
            </>
          )}

          {state === "signin" && (
            <>
              <div className={paymentPageStyles.iconWrapPending}>
                <AlertCircle className="w-9 h-9" />
              </div>
              <h1 className={paymentPageStyles.title}>Sign In to Verify</h1>
              <p className={paymentPageStyles.subtitle}>{message}</p>
              <button
                onClick={() => clerk.openSignIn()}
                className={`${paymentPageStyles.primaryBtn} cursor-pointer`}
              >
                Sign In
              </button>
            </>
          )}

          {state === "error" && (
            <>
              <div className={paymentPageStyles.iconWrapError}>
                <AlertCircle className="w-9 h-9" />
              </div>
              <h1 className={paymentPageStyles.title}>Verification Failed</h1>
              <p className={paymentPageStyles.subtitle}>{message}</p>
              <div className={paymentPageStyles.actions}>
                <Link to="/appointments" className={paymentPageStyles.primaryBtn}>
                  Check Appointments
                </Link>
                <Link to="/contact" className={paymentPageStyles.secondaryBtn}>
                  Contact Support
                </Link>
              </div>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
