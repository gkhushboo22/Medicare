export function scheduleToObject(schedule) {
  if (!schedule) return {};
  if (typeof schedule.forEach === "function" && !(schedule instanceof Array)) {
    const obj = {};
    schedule.forEach((val, key) => {
      obj[key] = Array.isArray(val) ? val : [];
    });
    return obj;
  }
  if (typeof schedule === "object") return schedule;
  return {};
}

export function normalizeTimeSlot(raw = "") {
  const s = String(raw || "").trim().replace(/\s+/g, " ");
  const m = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return s.toUpperCase();
  const hh = String(Number(m[1])).padStart(2, "0");
  const mm = m[2];
  const ampm = m[3].toUpperCase();
  return `${hh}:${mm} ${ampm}`;
}

export function findSlotInSchedule(schedule, date, time) {
  const obj = scheduleToObject(schedule);
  const dateKey = String(date || "").trim();
  const slots = Array.isArray(obj[dateKey]) ? obj[dateKey] : null;
  if (!slots || slots.length === 0) {
    return { ok: false, matchedTime: null, hasAnyDate: Object.keys(obj).length > 0 };
  }
  const target = normalizeTimeSlot(time);
  const matched = slots.find((slot) => normalizeTimeSlot(slot) === target);
  if (!matched) {
    return { ok: false, matchedTime: null, hasAnyDate: true };
  }
  return { ok: true, matchedTime: matched, hasAnyDate: true };
}

export function isValidMobile(mobile = "") {
  const digits = String(mobile || "").replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}
