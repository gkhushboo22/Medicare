import { Link, useSearchParams } from "react-router-dom";
import { XCircle } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { paymentPageStyles } from "../assets/dummyStyles";

export default function PaymentCancel() {
  const [searchParams] = useSearchParams();
  const type = searchParams.get("type") === "service" ? "service" : "doctor";

  return (
    <>
      <Navbar />
      <main className={paymentPageStyles.pageContainer}>
        <div className={paymentPageStyles.card}>
          <div className={paymentPageStyles.iconWrapError}>
            <XCircle className="w-9 h-9" />
          </div>
          <h1 className={paymentPageStyles.title}>Payment Canceled</h1>
          <p className={paymentPageStyles.subtitle}>
            Your online payment was not completed. No charges were made. You can view your pending booking or try again anytime.
          </p>
          <div className={paymentPageStyles.actions}>
            <Link to="/appointments" className={paymentPageStyles.primaryBtn}>
              My Appointments
            </Link>
            <Link
              to={type === "service" ? "/services" : "/doctors"}
              className={paymentPageStyles.secondaryBtn}
            >
              Browse {type === "service" ? "Services" : "Doctors"}
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
