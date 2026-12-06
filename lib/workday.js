// Helpers for daily reports and check-in / check-out.
// Times are stored in UTC; each person's own time zone (India, UAE…) is saved with the check-in,
// so "late" and "left early" are judged by their local clock.

export const START_HOUR = 9; // check-in after 9:00 AM local time counts as late
export const END_HOUR = 18; // check-out before 6:00 PM local time counts as leaving early

export function myTz() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  } catch {
    return "Asia/Kolkata";
  }
}

// "2026-12-06" for a moment in a time zone.
export function dayIn(tz, date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

// Minutes since local midnight, for the late / early checks.
function minutesIn(ts, tz) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ts));
  return Number(parts.find((p) => p.type === "hour").value) * 60 + Number(parts.find((p) => p.type === "minute").value);
}

export const isLate = (ts, tz) => !!ts && minutesIn(ts, tz) > START_HOUR * 60;
export const leftEarly = (ts, tz) => !!ts && minutesIn(ts, tz) < END_HOUR * 60;

// "9:12 AM GST" in the person's own time zone.
export function timeIn(ts, tz) {
  if (!ts) return "";
  return new Date(ts).toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", timeZoneName: "short" });
}

export function hoursBetween(a, b) {
  if (!a || !b) return null;
  return Math.round(((new Date(b) - new Date(a)) / 36e5) * 10) / 10;
}

export function formatDay(iso, opts = { weekday: "short", day: "numeric", month: "short" }) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, opts);
}

export function addDaysIso(iso, n) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

export const isMissingTable = (error) => ["42P01", "PGRST205", "PGRST202", "42883"].includes(error?.code);
export const WORKDAY_SQL_HINT =
  "Daily reports and check-in aren't switched on in the database yet. Ask an admin to run supabase/14_daily_reports_and_attendance.sql.";
