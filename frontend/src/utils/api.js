export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");

export async function apiRequest(path, { method = "GET", body, token, isFormData = false } = {}) {
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!isFormData && body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  let data = null;
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await res.json();
  } else {
    const text = await res.text();
    data = { message: text };
  }

  if (!res.ok) {
    const err = new Error(data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export function formatINR(value) {
  const num = Number(value) || 0;
  return `₹${num.toLocaleString("en-IN")}`;
}

export function formatDateParts(dateStr = "") {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { weekday: "", day: dateStr, month: "", full: dateStr };
  }
  return {
    weekday: parsed.toLocaleDateString("en-IN", { weekday: "short" }),
    day: parsed.toLocaleDateString("en-IN", { day: "2-digit" }),
    month: parsed.toLocaleDateString("en-IN", { month: "short" }),
    full: parsed.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
  };
}

export function normalizeScheduleEntries(schedule) {
  if (!schedule || typeof schedule !== "object") return [];
  return Object.entries(schedule)
    .filter(([, slots]) => Array.isArray(slots) && slots.length > 0)
    .sort(([a], [b]) => a.localeCompare(b));
}

export function getStatusBadgeClass(status, badgeStyles) {
  const key = String(status || "").toLowerCase();
  if (key === "completed") return badgeStyles.statusBadge.completed;
  if (key === "confirmed") return badgeStyles.statusBadge.confirmed;
  if (key === "canceled" || key === "cancelled") return badgeStyles.statusBadge.canceled;
  if (key === "pending") return badgeStyles.statusBadge.pending;
  return badgeStyles.statusBadge.default;
}

export function isValidPhone(phone = "") {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}
