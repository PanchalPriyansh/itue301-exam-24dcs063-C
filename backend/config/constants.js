// Business constants shared across models, middleware and controllers.

// Allowed appointment time slots (from the MediSlot scenario).
const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

const VISIT_TYPES = ['in-person', 'video'];

const ROLES = ['patient', 'doctor', 'admin'];

const APPOINTMENT_STATUSES = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];

// Forward-only status flow: each status maps to the ONLY status it may move to next.
const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

// A video visit costs 80% of the doctor's consultation fee.
const VIDEO_FEE_RATE = 0.8;

/**
 * Fee rule: the doctor's consultationFee, or 80% of it for a video visit,
 * rounded to the nearest rupee. Example: ₹500 doctor, video visit = ₹400.
 */
function calculateFee(consultationFee, visitType) {
  if (visitType === 'video') {
    return Math.round(consultationFee * VIDEO_FEE_RATE);
  }
  return consultationFee;
}

module.exports = {
  TIME_SLOTS,
  VISIT_TYPES,
  ROLES,
  APPOINTMENT_STATUSES,
  NEXT_STATUS,
  VIDEO_FEE_RATE,
  calculateFee,
};
