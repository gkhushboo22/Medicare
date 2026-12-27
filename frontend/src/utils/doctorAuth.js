export const DOCTOR_TOKEN_KEY = "doctorToken_v1";
export const DOCTOR_PROFILE_KEY = "doctorProfile_v1";

export function getDoctorToken() {
  try {
    return localStorage.getItem(DOCTOR_TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function getStoredDoctor() {
  try {
    const raw = localStorage.getItem(DOCTOR_PROFILE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setDoctorSession(token, doctor) {
  try {
    if (token) localStorage.setItem(DOCTOR_TOKEN_KEY, token);
    if (doctor) localStorage.setItem(DOCTOR_PROFILE_KEY, JSON.stringify(doctor));
    window.dispatchEvent(new Event("doctor-auth-change"));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearDoctorSession() {
  try {
    localStorage.removeItem(DOCTOR_TOKEN_KEY);
    localStorage.removeItem(DOCTOR_PROFILE_KEY);
    window.dispatchEvent(new Event("doctor-auth-change"));
  } catch {
    // Ignore storage errors
  }
}

export function getDoctorIdFromToken(token = getDoctorToken()) {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const payload = JSON.parse(atob(padded));
    return payload?.id || null;
  } catch {
    return null;
  }
}
