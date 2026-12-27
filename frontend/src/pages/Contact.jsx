import { useState } from "react";
import { useAuth } from "@clerk/clerk-react";
import {
  User,
  Mail,
  Phone,
  MapPin,
  MessageSquare,
  Send,
  Stethoscope,
  Loader2,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { contactPageStyles } from "../assets/dummyStyles";
import { apiRequest, isValidPhone } from "../utils/api";

export default function Contact() {
  const { isSignedIn, getToken } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    department: "",
    service: "",
    message: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState("");
  const [submitError, setSubmitError] = useState("");

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Full name is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      e.email = "Enter a valid email address.";
    }
    if (form.phone.trim() && !isValidPhone(form.phone)) {
      e.phone = "Enter a valid phone number (7–15 digits).";
    }
    if (form.message.trim().length < 5) {
      e.message = "Message must be at least 5 characters.";
    }
    return e;
  };

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
    setSubmitError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSentMessage("");
    setSubmitError("");
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length > 0) return;

    setSubmitting(true);
    try {
      const token = isSignedIn ? await getToken() : undefined;
      const res = await apiRequest("/api/contact", {
        method: "POST",
        token,
        body: form,
      });
      setSentMessage(res?.message || "Message sent successfully!");
      setForm({ name: "", email: "", phone: "", department: "", service: "", message: "" });
    } catch (err) {
      setSubmitError(err.message || "Failed to send message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className={contactPageStyles.pageContainer}>
        <style>{contactPageStyles.animationKeyframes}</style>
        <div className={contactPageStyles.bgAccent1} />
        <div className={contactPageStyles.bgAccent2} />

        <div className={contactPageStyles.gridContainer}>
          {/* Form Card */}
          <div className={contactPageStyles.formContainer}>
            <h1 className={contactPageStyles.formTitle}>Contact MediCare</h1>
            <p className={contactPageStyles.formSubtitle}>
              Questions about appointments, services, or feedback? We&apos;re here to help.
            </p>

            <form onSubmit={handleSubmit} className={contactPageStyles.formSpace} noValidate>
              <div className={contactPageStyles.formGrid}>
                <div>
                  <label className={contactPageStyles.label}>
                    <User className="w-4 h-4" /> Full Name *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={handleChange("name")}
                    placeholder="Your name"
                    className={contactPageStyles.input}
                  />
                  {errors.name && <p className={contactPageStyles.error}>{errors.name}</p>}
                </div>
                <div>
                  <label className={contactPageStyles.label}>
                    <Mail className="w-4 h-4" /> Email *
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={handleChange("email")}
                    placeholder="you@example.com"
                    className={contactPageStyles.input}
                  />
                  {errors.email && <p className={contactPageStyles.error}>{errors.email}</p>}
                </div>
              </div>

              <div className={contactPageStyles.formGrid}>
                <div>
                  <label className={contactPageStyles.label}>
                    <Phone className="w-4 h-4" /> Phone (optional)
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={handleChange("phone")}
                    placeholder="+91 98765 43210"
                    className={contactPageStyles.input}
                  />
                  {errors.phone && <p className={contactPageStyles.error}>{errors.phone}</p>}
                </div>
                <div>
                  <label className={contactPageStyles.label}>
                    <Stethoscope className="w-4 h-4" /> Department
                  </label>
                  <select
                    value={form.department}
                    onChange={handleChange("department")}
                    className={contactPageStyles.input}
                  >
                    <option value="">Select department</option>
                    <option value="Cardiology">Cardiology</option>
                    <option value="Orthopedics">Orthopedics</option>
                    <option value="Pediatrics">Pediatrics</option>
                    <option value="Diagnostics">Diagnostics</option>
                    <option value="General Medicine">General Medicine</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={contactPageStyles.label}>
                  <MessageSquare className="w-4 h-4" /> Message *
                </label>
                <textarea
                  rows="4"
                  value={form.message}
                  onChange={handleChange("message")}
                  placeholder="How can we assist you?"
                  className={contactPageStyles.textarea}
                />
                {errors.message && <p className={contactPageStyles.error}>{errors.message}</p>}
              </div>

              {submitError && <p className={contactPageStyles.error}>{submitError}</p>}

              <div className={contactPageStyles.buttonContainer}>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`${contactPageStyles.button} cursor-pointer disabled:opacity-60`}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Send Message
                    </>
                  )}
                </button>
                {sentMessage && <span className={contactPageStyles.sentMessage}>{sentMessage}</span>}
              </div>
            </form>
          </div>

          {/* Info & Map Card */}
          <div className={contactPageStyles.infoContainer}>
            <div className={contactPageStyles.infoCard}>
              <h2 className={contactPageStyles.infoTitle}>Visit Our Clinic</h2>
              <p className={contactPageStyles.infoText}>
                Our support desk is ready to assist with urgent bookings, lab reports, and referrals.
              </p>
              <div className={contactPageStyles.infoItem}>
                <MapPin className="w-4 h-4 text-emerald-700" />
                <span>42 MG Road, Indiranagar, Bengaluru, India</span>
              </div>
              <div className={contactPageStyles.infoItem}>
                <Phone className="w-4 h-4 text-emerald-700" />
                <span>+91 1800 123 456</span>
              </div>
              <div className={contactPageStyles.infoItem}>
                <Mail className="w-4 h-4 text-emerald-700" />
                <span>care@medicare.in</span>
              </div>
            </div>

            <iframe
              title="MediCare Location Map"
              src="https://www.openstreetmap.org/export/embed.html?bbox=77.59%2C12.95%2C77.66%2C13.00&layer=mapnik"
              className={contactPageStyles.map}
              loading="lazy"
            />

            <div className={contactPageStyles.hoursContainer}>
              <h3 className={contactPageStyles.hoursTitle}>Clinic Hours</h3>
              <p className={contactPageStyles.hoursText}>Mon – Sat: 8:00 AM – 8:00 PM</p>
              <p className={contactPageStyles.hoursText}>Sunday: 9:00 AM – 2:00 PM (Emergency 24/7)</p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
