// Date helpers. Appointment dates are stored at midnight UTC so that two
// bookings for the same calendar day compare as equal in MongoDB queries.

/**
 * Converts "YYYY-MM-DD" (or any parseable date) to a Date at 00:00:00 UTC.
 * Returns null when the value is not a real calendar date (e.g. 2026-02-30).
 */
function toUtcMidnight(value) {
  if (typeof value !== 'string' && !(value instanceof Date)) return null;

  const match = typeof value === 'string' && value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const date = new Date(Date.UTC(year, month, day));
    // Reject impossible dates that JavaScript would silently roll over.
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) {
      return null;
    }
    return date;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
}

/** Today's calendar date (server local time) as midnight UTC. */
function todayUtcMidnight() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

/** Formats a Date as YYYY-MM-DD (UTC). */
function toIsoDay(date) {
  return new Date(date).toISOString().slice(0, 10);
}

module.exports = { toUtcMidnight, todayUtcMidnight, toIsoDay };
