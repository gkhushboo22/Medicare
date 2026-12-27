import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Camera,
  Calendar,
  Clock,
  Plus,
  Trash2,
  Star,
  IndianRupee,
  Award,
  User,
  Edit3,
  Save,
  Stethoscope,
  MapPin,
  GraduationCap,
  Mail,
  Lock,
} from "lucide-react";
import DoctorNavbar from "../components/DoctorNavbar";
import Toast from "../components/Toast";
import { editProfilePageStyles } from "../assets/dummyStyles";
import { apiRequest, formatDateParts } from "../utils/api";
import {
  clearDoctorSession,
  getDoctorIdFromToken,
  getDoctorToken,
  getStoredDoctor,
  setDoctorSession,
} from "../utils/doctorAuth";
import fallbackDoctorImg from "../assets/HD1.png";

export default function DoctorEditProfile() {
  const navigate = useNavigate();
  const doctorId = getDoctorIdFromToken() || getStoredDoctor()?._id;

  const [doctor, setDoctor] = useState(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    specialization: "",
    experience: "",
    qualifications: "",
    location: "",
    about: "",
    fee: 0,
    patients: "",
    success: "",
    rating: 0,
    password: "",
  });
  const [schedule, setSchedule] = useState({});
  const [newDateInput, setNewDateInput] = useState("");
  const [slotInputs, setSlotInputs] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  const hydrateFromDoc = (doc) => {
    setDoctor(doc);
    setForm({
      name: doc.name || "",
      email: doc.email || "",
      specialization: doc.specialization || "",
      experience: doc.experience || "",
      qualifications: doc.qualifications || "",
      location: doc.location || "",
      about: doc.about || "",
      fee: doc.fee ?? 0,
      patients: doc.patients || "",
      success: doc.success || "",
      rating: doc.rating ?? 0,
      password: "",
    });
    setSchedule(doc.schedule && typeof doc.schedule === "object" ? doc.schedule : {});
    setImagePreview(doc.imageUrl || "");
    setImageFile(null);
  };

  const loadProfile = async () => {
    if (!doctorId) {
      clearDoctorSession();
      navigate("/doctor-admin/login", { replace: true });
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest(`/api/doctors/${doctorId}`);
      hydrateFromDoc(res?.data || {});
    } catch (err) {
      setError(err.message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      loadProfile();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorId]);

  const handleToggleAvailability = async () => {
    setToggling(true);
    try {
      const token = getDoctorToken();
      const res = await apiRequest(`/api/doctors/${doctorId}/toggle-availability`, {
        method: "POST",
        token,
      });
      const updated = res?.data;
      if (updated) {
        setDoctor(updated);
        setDoctorSession(token, updated);
        setToast({
          message: `Availability changed to ${updated.availability}.`,
          type: "success",
        });
      }
    } catch (err) {
      if (err.status === 401) {
        clearDoctorSession();
        navigate("/doctor-admin/login", { replace: true });
        return;
      }
      setToast({ message: err.message || "Could not toggle availability.", type: "error" });
    } finally {
      setToggling(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleAddDate = () => {
    if (!editing || !newDateInput) return;
    setSchedule((prev) => ({
      ...prev,
      [newDateInput]: prev[newDateInput] || [],
    }));
    setNewDateInput("");
  };

  const handleDeleteDate = (dateKey) => {
    if (!editing) return;
    setSchedule((prev) => {
      const next = { ...prev };
      delete next[dateKey];
      return next;
    });
  };

  const handleAddSlot = (dateKey) => {
    if (!editing) return;
    const raw = String(slotInputs[dateKey] || "").trim().toUpperCase();
    if (!raw) return;
    setSchedule((prev) => {
      const list = Array.isArray(prev[dateKey]) ? prev[dateKey] : [];
      if (list.includes(raw)) return prev;
      return { ...prev, [dateKey]: [...list, raw] };
    });
    setSlotInputs((prev) => ({ ...prev, [dateKey]: "" }));
  };

  const handleDeleteSlot = (dateKey, slot) => {
    if (!editing) return;
    setSchedule((prev) => ({
      ...prev,
      [dateKey]: (prev[dateKey] || []).filter((s) => s !== slot),
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = getDoctorToken();
      const fd = new FormData();
      fd.append("name", form.name);
      fd.append("email", form.email);
      fd.append("specialization", form.specialization);
      fd.append("experience", form.experience);
      fd.append("qualifications", form.qualifications);
      fd.append("location", form.location);
      fd.append("about", form.about);
      fd.append("fee", String(Number(form.fee) || 0));
      fd.append("patients", form.patients);
      fd.append("success", form.success);
      fd.append("rating", String(Number(form.rating) || 0));
      fd.append("schedule", JSON.stringify(schedule));
      if (form.password.trim()) {
        fd.append("password", form.password.trim());
      }
      if (imageFile) {
        fd.append("image", imageFile);
      }

      const res = await apiRequest(`/api/doctors/${doctorId}`, {
        method: "PUT",
        token,
        body: fd,
        isFormData: true,
      });

      const updated = res?.data;
      if (updated) {
        hydrateFromDoc(updated);
        setDoctorSession(token, updated);
      }
      setEditing(false);
      setToast({ message: "Profile & schedule updated successfully!", type: "success" });
    } catch (err) {
      if (err.status === 401) {
        clearDoctorSession();
        navigate("/doctor-admin/login", { replace: true });
        return;
      }
      setToast({ message: err.message || "Failed to update profile.", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className={editProfilePageStyles.loadingContainer}>
        <div>
          <div className={editProfilePageStyles.loadingSpinner} />
          <p className={editProfilePageStyles.loadingText}>Loading doctor profile...</p>
        </div>
      </div>
    );
  }

  if (error || !doctor) {
    return (
      <div className={editProfilePageStyles.pageContainer}>
        <DoctorNavbar />
        <p className={`${editProfilePageStyles.errorText} text-center py-12`}>
          {error || "Profile not found."}
        </p>
      </div>
    );
  }

  const isAvailable = doctor.availability === "Available" || doctor.availability === true;
  const sortedDates = Object.keys(schedule).sort();

  const textFields = [
    { key: "name", label: "Full Name", Icon: User },
    { key: "email", label: "Email Address", Icon: Mail, type: "email" },
    { key: "specialization", label: "Specialization", Icon: Stethoscope },
    { key: "experience", label: "Experience", Icon: Award },
    { key: "qualifications", label: "Qualifications", Icon: GraduationCap },
    { key: "location", label: "Clinic Location", Icon: MapPin },
    { key: "patients", label: "Patients Treated", Icon: User },
    { key: "success", label: "Success Rate", Icon: Star },
    { key: "password", label: "New Password (optional)", Icon: Lock, type: "password" },
  ];

  return (
    <div className={editProfilePageStyles.pageContainer}>
      <style>{editProfilePageStyles.customCSS}</style>
      <DoctorNavbar />

      <div className={editProfilePageStyles.maxWidthContainer}>
        <div className={editProfilePageStyles.mainCard}>
          <div className={editProfilePageStyles.headerBackground}>
            <div className={editProfilePageStyles.imageContainer}>
              <div className={editProfilePageStyles.imageWrapper}>
                <img
                  src={imagePreview || fallbackDoctorImg}
                  alt={doctor.name}
                  onError={(e) => {
                    e.currentTarget.src = fallbackDoctorImg;
                  }}
                  className={editProfilePageStyles.profileImage}
                />
                <label className={editProfilePageStyles.imageEditButton(editing)}>
                  <Camera className={editProfilePageStyles.imageEditIcon(editing)} />
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={!editing}
                    onChange={handleImageChange}
                    className={editProfilePageStyles.imageInput}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className={editProfilePageStyles.profileContent}>
            <div className={editProfilePageStyles.profileHeader}>
              <div className={editProfilePageStyles.profileInfo}>
                <h1 className={editProfilePageStyles.profileName}>{doctor.name}</h1>
                <p className={editProfilePageStyles.profileSubtitle}>
                  <Stethoscope className={editProfilePageStyles.subtitleIcon} />
                  {doctor.specialization || "Specialist"}
                </p>

                <div className={editProfilePageStyles.statsContainer}>
                  <div className={editProfilePageStyles.ratingStatItem}>
                    <Star className={editProfilePageStyles.statAmberIcon("star")} />
                    <span className={editProfilePageStyles.statAmberValue}>
                      {editing ? (
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="5"
                          value={form.rating}
                          onChange={(e) => setForm((p) => ({ ...p, rating: e.target.value }))}
                          className={editProfilePageStyles.statInput}
                        />
                      ) : (
                        Number(doctor.rating || 0).toFixed(1)
                      )}
                    </span>
                  </div>

                  <div className={editProfilePageStyles.feeStatItem}>
                    <IndianRupee className={editProfilePageStyles.statAmberIcon("fee")} />
                    <span className={editProfilePageStyles.statAmberValue}>
                      {editing ? (
                        <input
                          type="number"
                          min="0"
                          value={form.fee}
                          onChange={(e) => setForm((p) => ({ ...p, fee: e.target.value }))}
                          className={editProfilePageStyles.statInput}
                        />
                      ) : (
                        doctor.fee ?? 0
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className={editProfilePageStyles.actionButtons}>
                <button
                  type="button"
                  disabled={toggling}
                  onClick={handleToggleAvailability}
                  className={editProfilePageStyles.availabilityToggle(isAvailable)}
                >
                  <span className={editProfilePageStyles.toggleTrack(isAvailable)}>
                    <span className={editProfilePageStyles.toggleThumb(isAvailable)} />
                  </span>
                  <span className={editProfilePageStyles.toggleText(isAvailable)}>
                    {toggling ? "Updating..." : isAvailable ? "Available" : "Unavailable"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => (editing ? handleSave() : setEditing(true))}
                  disabled={saving}
                  className={editProfilePageStyles.editButton}
                >
                  <span className={editProfilePageStyles.editButtonContent}>
                    {editing ? <Save className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
                    {editing ? (saving ? "Saving..." : "Save Changes") : "Edit Profile"}
                  </span>
                </button>
              </div>
            </div>

            {/* Details Form */}
            <section className={editProfilePageStyles.formSection}>
              <h2 className={editProfilePageStyles.sectionTitle}>
                <span className={editProfilePageStyles.sectionIconContainer}>
                  <User className={editProfilePageStyles.sectionIcon} />
                </span>
                Profile Details
              </h2>

              <div className={editProfilePageStyles.fieldGrid}>
                {textFields.map(({ key, label, Icon, type = "text" }) => (
                  <div key={key} className={editProfilePageStyles.fieldGroup}>
                    <div className={editProfilePageStyles.fieldHeader}>
                      <span className={editProfilePageStyles.fieldIconContainer(editing)}>
                        <Icon className={editProfilePageStyles.fieldIcon} />
                      </span>
                      <label className={editProfilePageStyles.fieldLabel}>{label}</label>
                    </div>
                    <input
                      type={type}
                      disabled={!editing}
                      value={form[key]}
                      placeholder={key === "password" ? "Leave blank to keep current" : ""}
                      onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
                      className={editProfilePageStyles.inputBase(editing)}
                    />
                  </div>
                ))}
              </div>

              <div className="mt-6">
                <label className={`${editProfilePageStyles.fieldLabel} block mb-2`}>About</label>
                <textarea
                  rows="3"
                  disabled={!editing}
                  value={form.about}
                  onChange={(e) => setForm((prev) => ({ ...prev, about: e.target.value }))}
                  className={editProfilePageStyles.aboutTextarea(editing)}
                />
              </div>
            </section>

            {/* Schedule Section */}
            <section className={editProfilePageStyles.formSection}>
              <div className={editProfilePageStyles.scheduleHeader}>
                <h2 className={editProfilePageStyles.sectionTitle}>
                  <span className={editProfilePageStyles.sectionIconContainer}>
                    <Calendar className={editProfilePageStyles.sectionIcon} />
                  </span>
                  Consultation Schedule
                </h2>

                {editing && (
                  <div className={editProfilePageStyles.addDateContainer}>
                    <input
                      type="date"
                      value={newDateInput}
                      onChange={(e) => setNewDateInput(e.target.value)}
                      className={editProfilePageStyles.addDateInput}
                    />
                    <button
                      type="button"
                      onClick={handleAddDate}
                      className={`${editProfilePageStyles.addDateButton} cursor-pointer`}
                    >
                      <Plus className={editProfilePageStyles.addDateIcon} />
                      Add Date
                    </button>
                  </div>
                )}
              </div>

              {sortedDates.length === 0 ? (
                <div className={editProfilePageStyles.emptySchedule}>
                  <Calendar className={editProfilePageStyles.emptyScheduleIcon} />
                  <p className={editProfilePageStyles.emptyScheduleText}>
                    No schedule dates added yet.
                  </p>
                  <p className={editProfilePageStyles.emptyScheduleSubtext}>
                    Click &ldquo;Edit Profile&rdquo; to add consultation dates and time slots.
                  </p>
                </div>
              ) : (
                <div className={editProfilePageStyles.scheduleGrid}>
                  {sortedDates.map((dateKey) => {
                    const slots = schedule[dateKey] || [];
                    return (
                      <div key={dateKey} className={editProfilePageStyles.dateCard}>
                        <div className={editProfilePageStyles.dateHeader}>
                          <div className="flex items-center gap-2">
                            <span className={editProfilePageStyles.dateIconContainer}>
                              <Calendar className={editProfilePageStyles.dateIcon} />
                            </span>
                            <div>
                              <div className={editProfilePageStyles.dateTitle}>
                                {formatDateParts(dateKey).full}
                              </div>
                              <div className={editProfilePageStyles.dateSubtitle}>{dateKey}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!editing}
                            onClick={() => handleDeleteDate(dateKey)}
                            className={editProfilePageStyles.dateDeleteButton(editing)}
                          >
                            <Trash2 className={editProfilePageStyles.dateDeleteIcon} />
                          </button>
                        </div>

                        <div className={editProfilePageStyles.timeSlotContainer}>
                          {slots.map((slot) => (
                            <div key={slot} className={editProfilePageStyles.timeSlotItem}>
                              <span className="flex items-center gap-2">
                                <Clock className={editProfilePageStyles.timeSlotIcon} />
                                <span className={editProfilePageStyles.timeSlotText}>{slot}</span>
                              </span>
                              <button
                                type="button"
                                disabled={!editing}
                                onClick={() => handleDeleteSlot(dateKey, slot)}
                                className={editProfilePageStyles.timeSlotDeleteButton(editing)}
                              >
                                <Trash2 className={editProfilePageStyles.timeSlotDeleteIcon} />
                              </button>
                            </div>
                          ))}

                          {editing && (
                            <div className={`${editProfilePageStyles.addSlotContainer} flex gap-2`}>
                              <input
                                type="text"
                                placeholder="e.g. 09:00 AM"
                                value={slotInputs[dateKey] || ""}
                                onChange={(e) =>
                                  setSlotInputs((prev) => ({
                                    ...prev,
                                    [dateKey]: e.target.value,
                                  }))
                                }
                                className={editProfilePageStyles.addSlotInput}
                              />
                              <button
                                type="button"
                                onClick={() => handleAddSlot(dateKey)}
                                className={editProfilePageStyles.addSlotButton}
                              >
                                <Plus className={editProfilePageStyles.addSlotIcon} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {editing && (
              <div className={editProfilePageStyles.actionsSection}>
                <p className={editProfilePageStyles.actionsText}>
                  Remember to save changes before leaving this page.
                </p>
                <div className={editProfilePageStyles.actionsButtons}>
                  <button
                    type="button"
                    onClick={() => {
                      hydrateFromDoc(doctor);
                      setEditing(false);
                    }}
                    className={editProfilePageStyles.resetButton}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSave}
                    className={editProfilePageStyles.saveButton}
                  >
                    <span className={editProfilePageStyles.saveButtonContent}>
                      {saving && <span className={editProfilePageStyles.saveSpinner} />}
                      {saving ? "Saving..." : "Save Profile & Schedule"}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />
    </div>
  );
}
