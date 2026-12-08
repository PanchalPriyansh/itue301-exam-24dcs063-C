// Shared appointment constants and helpers (mirror the backend rules).

export const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

export const STATUS_OPTIONS = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];

export const VISIT_TYPE_OPTIONS = ['in-person', 'video'];

export const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

/** Fee rule: consultationFee, or 80% of it for a video visit (nearest rupee). */
export function calculateFee(consultationFee, visitType) {
  return visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;
}

/** Formats an ISO date (stored at midnight UTC) as DD/MM/YYYY. */
export function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${date.getUTCFullYear()}`;
}

/** Today's date as YYYY-MM-DD in the user's local time (for <input type="date" min>). */
export function todayIso() {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${mm}-${dd}`;
}

/** Formats a number as Indian rupees, e.g. 1200 → "₹1,200". */
export function formatRupees(amount) {
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

/** "in-consultation" → "In Consultation" */
export function titleCase(value) {
  return String(value)
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
