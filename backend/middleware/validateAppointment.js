const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES } = require('../config/constants');
const { toUtcMidnight, todayUtcMidnight } = require('../utils/date');

// Validates the POST /appointments body and returns 400 BEFORE any database call.
function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};
  const errors = [];

  // mongoose.isValidObjectId checks the format only — no database call.
  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    errors.push('doctorId must be a valid doctor id');
  }

  const appointmentDate = toUtcMidnight(date);
  if (!appointmentDate) {
    errors.push('date must be a valid date (YYYY-MM-DD)');
  } else if (appointmentDate < todayUtcMidnight()) {
    errors.push('date cannot be in the past');
  }

  if (!TIME_SLOTS.includes(timeSlot)) {
    errors.push(`timeSlot must be one of: ${TIME_SLOTS.join(', ')}`);
  }

  if (visitType !== undefined && !VISIT_TYPES.includes(visitType)) {
    errors.push(`visitType must be one of: ${VISIT_TYPES.join(', ')}`);
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: errors.join('; '), errors });
  }

  // Hand the normalised (midnight UTC) date to the controller.
  req.body.date = appointmentDate;
  return next();
}

module.exports = validateAppointment;
