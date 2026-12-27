import { useEffect, useState } from "react";
import { useAuth, useClerk } from "@clerk/clerk-react";
import {
  ShieldAlert,
  Lock,
  Plus,
  Trash2,
  Loader2,
  Upload,
  Stethoscope,
  BriefcaseMedical,
  Mail,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Toast from "../components/Toast";
import { adminPageStyles, uiHelperStyles } from "../assets/dummyStyles";
import { apiRequest, formatINR } from "../utils/api";
import fallbackDoctorImg from "../assets/HD1.png";
import fallbackServiceImg from "../assets/S1.png";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatServiceSlotString(dateStr, timeStr) {
  const [y, m, d] = String(dateStr || "").split("-").map(Number);
  if (!y || !m || !d) return "";
  const mon = MONTHS[m - 1];
  const t = String(timeStr || "").trim().toUpperCase();
  if (!mon || !t) return "";
  return `${String(d).padStart(2, "0")} ${mon} ${y} • ${t}`;
}

export default function AdminDashboard() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const clerk = useClerk();

  const [tab, setTab] = useState("doctors"); // doctors | services | messages
  const [authStatus, setAuthStatus] = useState("checking"); // checking | ok | forbidden | error
  const [authError, setAuthError] = useState("");

  const [doctors, setDoctors] = useState([]);
  const [services, setServices] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "success" });

  // Add Doctor form
  const [docForm, setDocForm] = useState({
    name: "",
    email: "",
    password: "",
    specialization: "",
    fee: "",
    experience: "",
    qualifications: "",
    location: "",
    about: "",
    availability: "Available",
    scheduleDate: "",
    scheduleSlots: "09:00 AM, 10:30 AM, 02:00 PM",
  });
  const [docImage, setDocImage] = useState(null);

  // Add Service form
  const [svcForm, setSvcForm] = useState({
    name: "",
    shortDescription: "",
    about: "",
    price: "",
    available: true,
    instructions: "",
    slotDate: "",
    slotTimes: "09:00 AM, 11:00 AM, 03:00 PM",
  });
  const [svcImage, setSvcImage] = useState(null);

  const loadAdminData = async () => {
    setLoading(true);
    setAuthError("");
    try {
      const token = await getToken();
      // Verify admin permission against protected endpoint
      const msgRes = await apiRequest("/api/contact", { token });
      setMessages(msgRes?.messages || []);
      const [docRes, svcRes] = await Promise.all([
        apiRequest("/api/doctors?limit=200"),
        apiRequest("/api/services"),
      ]);
      setDoctors(docRes?.doctors || docRes?.data || []);
      setServices(svcRes?.data || []);
      setAuthStatus("ok");
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        setAuthStatus("forbidden");
        setAuthError(
          err.message || "Your Clerk account does not have admin permissions (MAJOR_ADMIN_ID)."
        );
      } else {
        setAuthStatus("error");
        setAuthError(err.message || "Failed to verify admin access.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const t = setTimeout(() => {
      loadAdminData();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn]);

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    if (!docForm.name.trim() || !docForm.email.trim() || !docForm.password) {
      setToast({ message: "Name, email, and password are required.", type: "error" });
      return;
    }

    setBusy(true);
    try {
      const token = await getToken();
      const fd = new FormData();
      fd.append("name", docForm.name.trim());
      fd.append("email", docForm.email.trim());
      fd.append("password", docForm.password);
      fd.append("specialization", docForm.specialization.trim());
      fd.append("fee", String(Number(docForm.fee) || 0));
      fd.append("experience", docForm.experience.trim());
      fd.append("qualifications", docForm.qualifications.trim());
      fd.append("location", docForm.location.trim());
      fd.append("about", docForm.about.trim());
      fd.append("availability", docForm.availability);

      if (docForm.scheduleDate && docForm.scheduleSlots.trim()) {
        const slots = docForm.scheduleSlots
          .split(",")
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean);
        fd.append("schedule", JSON.stringify({ [docForm.scheduleDate]: slots }));
      }
      if (docImage) {
        fd.append("image", docImage);
      }

      await apiRequest("/api/doctors", {
        method: "POST",
        token,
        body: fd,
        isFormData: true,
      });

      setToast({ message: "Doctor added successfully!", type: "success" });
      setDocForm({
        name: "",
        email: "",
        password: "",
        specialization: "",
        fee: "",
        experience: "",
        qualifications: "",
        location: "",
        about: "",
        availability: "Available",
        scheduleDate: "",
        scheduleSlots: "09:00 AM, 10:30 AM, 02:00 PM",
      });
      setDocImage(null);
      await loadAdminData();
    } catch (err) {
      setToast({ message: err.message || "Failed to add doctor.", type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDoctor = async (id, name) => {
    if (!window.confirm(`Remove doctor "${name}"?`)) return;
    setBusy(true);
    try {
      const token = await getToken();
      await apiRequest(`/api/doctors/${id}`, { method: "DELETE", token });
      setToast({ message: "Doctor removed.", type: "success" });
      await loadAdminData();
    } catch (err) {
      setToast({ message: err.message || "Failed to remove doctor.", type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    if (!svcForm.name.trim()) {
      setToast({ message: "Service name is required.", type: "error" });
      return;
    }

    setBusy(true);
    try {
      const token = await getToken();
      const fd = new FormData();
      fd.append("name", svcForm.name.trim());
      fd.append("shortDescription", svcForm.shortDescription.trim());
      fd.append("about", svcForm.about.trim());
      fd.append("price", String(Number(svcForm.price) || 0));
      fd.append("availability", svcForm.available ? "available" : "unavailable");

      const instArr = svcForm.instructions
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      if (instArr.length > 0) {
        fd.append("instructions", JSON.stringify(instArr));
      }

      if (svcForm.slotDate && svcForm.slotTimes.trim()) {
        const formattedSlots = svcForm.slotTimes
          .split(",")
          .map((t) => formatServiceSlotString(svcForm.slotDate, t))
          .filter(Boolean);
        fd.append("slots", JSON.stringify(formattedSlots));
      }
      if (svcImage) {
        fd.append("image", svcImage);
      }

      await apiRequest("/api/services", {
        method: "POST",
        token,
        body: fd,
        isFormData: true,
      });

      setToast({ message: "Service added successfully!", type: "success" });
      setSvcForm({
        name: "",
        shortDescription: "",
        about: "",
        price: "",
        available: true,
        instructions: "",
        slotDate: "",
        slotTimes: "09:00 AM, 11:00 AM, 03:00 PM",
      });
      setSvcImage(null);
      await loadAdminData();
    } catch (err) {
      setToast({ message: err.message || "Failed to add service.", type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteService = async (id, name) => {
    if (!window.confirm(`Remove service "${name}"?`)) return;
    setBusy(true);
    try {
      const token = await getToken();
      await apiRequest(`/api/services/${id}`, { method: "DELETE", token });
      setToast({ message: "Service removed.", type: "success" });
      await loadAdminData();
    } catch (err) {
      setToast({ message: err.message || "Failed to remove service.", type: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className={adminPageStyles.pageContainer}>
        <div className={adminPageStyles.wrapper}>
          {!isLoaded ? (
            <div className="flex justify-center py-16 text-emerald-700">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
          ) : !isSignedIn ? (
            <div className={uiHelperStyles.authGateCard}>
              <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Lock className="w-7 h-7" />
              </div>
              <h1 className="text-2xl font-bold text-emerald-900 mb-2">Admin Sign In Required</h1>
              <p className="text-sm text-gray-600 mb-6">
                Sign in with your Clerk admin account (`MAJOR_ADMIN_ID`) to manage doctors and services.
              </p>
              <button
                onClick={() => clerk.openSignIn()}
                className={adminPageStyles.primaryBtn}
              >
                Sign In
              </button>
            </div>
          ) : authStatus === "checking" || (loading && authStatus !== "ok") ? (
            <div className="flex justify-center py-16 text-emerald-700">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
          ) : authStatus !== "ok" ? (
            <div className={uiHelperStyles.authGateCard}>
              <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <h1 className="text-2xl font-bold text-emerald-900 mb-2">Access Denied</h1>
              <p className="text-sm text-gray-600 mb-4">{authError}</p>
              <button onClick={loadAdminData} className={adminPageStyles.primaryBtn}>
                Retry
              </button>
            </div>
          ) : (
            <>
              <header className={adminPageStyles.header}>
                <h1 className={adminPageStyles.title}>Admin Control Panel</h1>
                <p className={adminPageStyles.subtitle}>
                  Add or remove doctors and services, and review patient contact messages.
                </p>
              </header>

              <div className={uiHelperStyles.tabGroup}>
                <button
                  type="button"
                  onClick={() => setTab("doctors")}
                  className={uiHelperStyles.tabBtn(tab === "doctors")}
                >
                  <Stethoscope className="w-4 h-4 inline mr-1.5" />
                  Doctors ({doctors.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab("services")}
                  className={uiHelperStyles.tabBtn(tab === "services")}
                >
                  <BriefcaseMedical className="w-4 h-4 inline mr-1.5" />
                  Services ({services.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab("messages")}
                  className={uiHelperStyles.tabBtn(tab === "messages")}
                >
                  <Mail className="w-4 h-4 inline mr-1.5" />
                  Messages ({messages.length})
                </button>
              </div>

              {tab === "doctors" && (
                <>
                  <form onSubmit={handleAddDoctor} className={adminPageStyles.card}>
                    <h2 className={adminPageStyles.sectionTitle}>Add New Doctor</h2>
                    <div className={adminPageStyles.formGrid}>
                      <input
                        placeholder="Full Name *"
                        value={docForm.name}
                        onChange={(e) => setDocForm((p) => ({ ...p, name: e.target.value }))}
                        className={adminPageStyles.input}
                        required
                      />
                      <input
                        type="email"
                        placeholder="Email *"
                        value={docForm.email}
                        onChange={(e) => setDocForm((p) => ({ ...p, email: e.target.value }))}
                        className={adminPageStyles.input}
                        required
                      />
                      <input
                        type="password"
                        placeholder="Password *"
                        value={docForm.password}
                        onChange={(e) => setDocForm((p) => ({ ...p, password: e.target.value }))}
                        className={adminPageStyles.input}
                        required
                      />
                      <input
                        placeholder="Specialization"
                        value={docForm.specialization}
                        onChange={(e) =>
                          setDocForm((p) => ({ ...p, specialization: e.target.value }))
                        }
                        className={adminPageStyles.input}
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Fee (INR)"
                        value={docForm.fee}
                        onChange={(e) => setDocForm((p) => ({ ...p, fee: e.target.value }))}
                        className={adminPageStyles.input}
                      />
                      <input
                        placeholder="Experience (e.g. 10 yrs)"
                        value={docForm.experience}
                        onChange={(e) => setDocForm((p) => ({ ...p, experience: e.target.value }))}
                        className={adminPageStyles.input}
                      />
                      <input
                        placeholder="Qualifications (e.g. MBBS, MD)"
                        value={docForm.qualifications}
                        onChange={(e) =>
                          setDocForm((p) => ({ ...p, qualifications: e.target.value }))
                        }
                        className={adminPageStyles.input}
                      />
                      <input
                        placeholder="Clinic Location"
                        value={docForm.location}
                        onChange={(e) => setDocForm((p) => ({ ...p, location: e.target.value }))}
                        className={adminPageStyles.input}
                      />
                      <select
                        value={docForm.availability}
                        onChange={(e) =>
                          setDocForm((p) => ({ ...p, availability: e.target.value }))
                        }
                        className={adminPageStyles.input}
                      >
                        <option value="Available">Available</option>
                        <option value="Unavailable">Unavailable</option>
                      </select>
                      <input
                        type="date"
                        value={docForm.scheduleDate}
                        onChange={(e) =>
                          setDocForm((p) => ({ ...p, scheduleDate: e.target.value }))
                        }
                        className={adminPageStyles.input}
                      />
                      <input
                        placeholder="Slots (comma-separated, e.g. 09:00 AM, 10:30 AM)"
                        value={docForm.scheduleSlots}
                        onChange={(e) =>
                          setDocForm((p) => ({ ...p, scheduleSlots: e.target.value }))
                        }
                        className={adminPageStyles.input}
                      />
                      <label className={`${adminPageStyles.input} flex items-center gap-2 cursor-pointer`}>
                        <Upload className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span className="truncate text-emerald-800">
                          {docImage ? docImage.name : "Upload photo (image)"}
                        </span>
                        <input
                          type="file"
                          name="image"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => setDocImage(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <textarea
                      rows="2"
                      placeholder="Short bio / about doctor"
                      value={docForm.about}
                      onChange={(e) => setDocForm((p) => ({ ...p, about: e.target.value }))}
                      className={`${adminPageStyles.textarea} mt-4`}
                    />
                    <div className="mt-4">
                      <button type="submit" disabled={busy} className={adminPageStyles.primaryBtn}>
                        <Plus className="w-4 h-4" />
                        {busy ? "Saving..." : "Add Doctor"}
                      </button>
                    </div>
                  </form>

                  <div className={adminPageStyles.listGrid}>
                    {doctors.length === 0 ? (
                      <p className="col-span-full text-center text-emerald-700 py-8">
                        No doctors added yet.
                      </p>
                    ) : (
                      doctors.map((doc) => {
                        const id = doc._id || doc.id;
                        return (
                          <div key={id} className={adminPageStyles.itemCard}>
                            <div className="flex items-center gap-3">
                              <img
                                src={doc.imageUrl || fallbackDoctorImg}
                                alt={doc.name}
                                onError={(e) => {
                                  e.currentTarget.src = fallbackDoctorImg;
                                }}
                                className={adminPageStyles.itemImage}
                              />
                              <div className="min-w-0">
                                <h3 className="font-bold text-emerald-900 truncate">{doc.name}</h3>
                                <p className="text-xs text-emerald-700 truncate">
                                  {doc.specialization || "General"}
                                </p>
                                <p className="text-xs text-gray-500 truncate">
                                  {doc.raw?.email || ""}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center justify-between text-xs text-emerald-800">
                              <span>Fee: {formatINR(doc.fee)}</span>
                              <span>{doc.availability}</span>
                              <span>Appts: {doc.appointmentsTotal || 0}</span>
                            </div>
                            <div className="flex justify-end">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleDeleteDoctor(id, doc.name)}
                                className={adminPageStyles.dangerBtn}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Remove
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}

              {tab === "services" && (
                <>
                  <form onSubmit={handleAddService} className={adminPageStyles.card}>
                    <h2 className={adminPageStyles.sectionTitle}>Add New Service</h2>
                    <div className={adminPageStyles.formGrid}>
                      <input
                        placeholder="Service Name *"
                        value={svcForm.name}
                        onChange={(e) => setSvcForm((p) => ({ ...p, name: e.target.value }))}
                        className={adminPageStyles.input}
                        required
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Price (INR)"
                        value={svcForm.price}
                        onChange={(e) => setSvcForm((p) => ({ ...p, price: e.target.value }))}
                        className={adminPageStyles.input}
                      />
                      <select
                        value={svcForm.available ? "available" : "unavailable"}
                        onChange={(e) =>
                          setSvcForm((p) => ({
                            ...p,
                            available: e.target.value === "available",
                          }))
                        }
                        className={adminPageStyles.input}
                      >
                        <option value="available">Available</option>
                        <option value="unavailable">Unavailable</option>
                      </select>
                      <input
                        placeholder="Short Description"
                        value={svcForm.shortDescription}
                        onChange={(e) =>
                          setSvcForm((p) => ({ ...p, shortDescription: e.target.value }))
                        }
                        className={adminPageStyles.input}
                      />
                      <input
                        type="date"
                        value={svcForm.slotDate}
                        onChange={(e) => setSvcForm((p) => ({ ...p, slotDate: e.target.value }))}
                        className={adminPageStyles.input}
                      />
                      <input
                        placeholder="Slot times (e.g. 09:00 AM, 11:00 AM)"
                        value={svcForm.slotTimes}
                        onChange={(e) => setSvcForm((p) => ({ ...p, slotTimes: e.target.value }))}
                        className={adminPageStyles.input}
                      />
                      <label className={`${adminPageStyles.input} flex items-center gap-2 cursor-pointer`}>
                        <Upload className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span className="truncate text-emerald-800">
                          {svcImage ? svcImage.name : "Upload image"}
                        </span>
                        <input
                          type="file"
                          name="image"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => setSvcImage(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                      <textarea
                        rows="2"
                        placeholder="About this service"
                        value={svcForm.about}
                        onChange={(e) => setSvcForm((p) => ({ ...p, about: e.target.value }))}
                        className={adminPageStyles.textarea}
                      />
                      <textarea
                        rows="2"
                        placeholder="Instructions (one per line)"
                        value={svcForm.instructions}
                        onChange={(e) =>
                          setSvcForm((p) => ({ ...p, instructions: e.target.value }))
                        }
                        className={adminPageStyles.textarea}
                      />
                    </div>
                    <div className="mt-4">
                      <button type="submit" disabled={busy} className={adminPageStyles.primaryBtn}>
                        <Plus className="w-4 h-4" />
                        {busy ? "Saving..." : "Add Service"}
                      </button>
                    </div>
                  </form>

                  <div className={adminPageStyles.listGrid}>
                    {services.length === 0 ? (
                      <p className="col-span-full text-center text-emerald-700 py-8">
                        No services added yet.
                      </p>
                    ) : (
                      services.map((svc) => (
                        <div key={svc._id} className={adminPageStyles.itemCard}>
                          <div className="flex items-center gap-3">
                            <img
                              src={svc.imageUrl || fallbackServiceImg}
                              alt={svc.name}
                              onError={(e) => {
                                e.currentTarget.src = fallbackServiceImg;
                              }}
                              className={adminPageStyles.itemImage}
                            />
                            <div className="min-w-0">
                              <h3 className="font-bold text-emerald-900 truncate">{svc.name}</h3>
                              <p className="text-xs text-emerald-700">{formatINR(svc.price)}</p>
                              <p className="text-xs text-gray-500">
                                {svc.available ? "Available" : "Unavailable"}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-xs text-emerald-800">
                            <span>Total: {svc.totalAppointments || 0}</span>
                            <span>Done: {svc.completed || 0}</span>
                            <span>Canceled: {svc.canceled || 0}</span>
                          </div>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeleteService(svc._id, svc.name)}
                              className={adminPageStyles.dangerBtn}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Remove
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}

              {tab === "messages" && (
                <div className={adminPageStyles.listGrid}>
                  {messages.length === 0 ? (
                    <p className="col-span-full text-center text-emerald-700 py-8">
                      No contact messages yet.
                    </p>
                  ) : (
                    messages.map((m) => (
                      <div key={m._id} className={adminPageStyles.itemCard}>
                        <div>
                          <h3 className="font-bold text-emerald-900">{m.name}</h3>
                          <p className="text-xs text-emerald-700">{m.email}</p>
                          {m.phone && <p className="text-xs text-gray-500">{m.phone}</p>}
                          {m.department && (
                            <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
                              {m.department}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-700">{m.message}</p>
                        <p className="text-[11px] text-gray-400">
                          {new Date(m.createdAt).toLocaleString()}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>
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
