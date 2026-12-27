import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import Toast from "../components/Toast";
import { loginPageStyles } from "../assets/dummyStyles";
import { apiRequest } from "../utils/api";
import { getDoctorToken, setDoctorSession } from "../utils/doctorAuth";
import logo from "../assets/logo.png";

export default function DoctorLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  if (getDoctorToken()) {
    return <Navigate to="/doctor-admin/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest("/api/doctors/login", {
        method: "POST",
        body: { email: email.trim(), password },
      });

      if (!res?.token) {
        throw new Error("Login succeeded but no token was returned.");
      }

      setDoctorSession(res.token, res.data || null);
      setToast({ message: "Welcome back! Redirecting to dashboard...", type: "success" });
      navigate("/doctor-admin/dashboard", { replace: true });
    } catch (err) {
      const msg = err.message || "Invalid email or password.";
      setError(msg);
      setToast({ message: msg, type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className={loginPageStyles.mainContainer}>
      <Link to="/" className={loginPageStyles.backButton}>
        <ArrowLeft className={loginPageStyles.backButtonIcon} />
        Back to Home
      </Link>

      <div className={loginPageStyles.loginCard}>
        <div className={loginPageStyles.logoContainer}>
          <img src={logo} alt="MediCare" className={loginPageStyles.logo} />
        </div>
        <h1 className={loginPageStyles.title}>Doctor Portal</h1>
        <p className={loginPageStyles.subtitle}>
          Sign in to manage your appointments, availability, and schedule.
        </p>

        <form onSubmit={handleSubmit} className={loginPageStyles.form}>
          <input
            type="email"
            placeholder="Doctor Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={loginPageStyles.input}
            autoComplete="email"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={loginPageStyles.input}
            autoComplete="current-password"
            required
          />

          {error && <p className="text-center text-sm text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className={`${loginPageStyles.submitButton} cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2`}
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Signing In...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>
      </div>

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />
    </main>
  );
}
