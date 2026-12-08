const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const asyncHandler = require('../utils/asyncHandler');
const appointmentEvents = require('../events/appointmentEvents');
const { calculateFee, NEXT_STATUS } = require('../config/constants');
const { toIsoDay, toUtcMidnight } = require('../utils/date');

const DOCTOR_FIELDS = 'name specialization';

// Unique appointment number: "MS" + timestamp + 3 random digits, e.g. MS1765180812345042
function generateAppointmentNo() {
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `MS${Date.now()}${random}`;
}

// POST /api/v1/appointments  (Patient)
// validateAppointment has already checked the body and normalised the date.
const bookAppointment = asyncHandler(async (req, res) => {
  const { doctorId, date, timeSlot } = req.body;
  const visitType = req.body.visitType || 'in-person';

  // (a) Doctor must exist and be available → else 400
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    return res.status(400).json({ success: false, message: 'Selected doctor does not exist' });
  }
  if (!doctor.isAvailable) {
    return res
      .status(400)
      .json({ success: false, message: `${doctor.name} is not available for bookings right now` });
  }

  // (b) Slot clash: same doctor, same date, same slot, not cancelled → 409
  const clash = await Appointment.findOne({
    doctorId,
    date,
    timeSlot,
    status: { $ne: 'cancelled' },
  });
  if (clash) {
    return res.status(409).json({
      success: false,
      message: `${doctor.name} is already booked on ${toIsoDay(date)} at ${timeSlot}. Please choose another slot.`,
    });
  }

  // (c) Fee is always computed on the server; any client-sent fee is ignored.
  const fee = calculateFee(doctor.consultationFee, visitType);

  // (d) + (e) Generate a unique appointmentNo, save, return 201.
  const appointment = await Appointment.create({
    appointmentNo: generateAppointmentNo(),
    patientId: req.user.id,
    doctorId: doctor._id,
    date,
    timeSlot,
    visitType,
    fee,
  });
  await appointment.populate('doctorId', DOCTOR_FIELDS);

  res.status(201).json({
    success: true,
    message: `Appointment booked. Your appointment number is ${appointment.appointmentNo}`,
    data: appointment,
  });

  // Background work AFTER the response: the event is emitted once the 201 has
  // been sent (requestLogger's 'finish' listener runs first), so the patient
  // never waits for the 2-second SMS simulation in the reminder listener.
  const payload = {
    appointmentNo: appointment.appointmentNo,
    doctorName: doctor.name,
    date: toIsoDay(appointment.date),
    timeSlot: appointment.timeSlot,
  };
  res.once('finish', () => appointmentEvents.emit('appointment-booked', payload));
});

// GET /api/v1/appointments/my  (Patient)
// Only the logged-in patient's appointments, newest date first, doctor populated.
const getMyAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1, timeSlot: -1 })
    .populate('doctorId', DOCTOR_FIELDS);

  return res.status(200).json({ success: true, count: appointments.length, data: appointments });
});

// GET /api/v1/appointments  (Doctor / Admin) — clinic-wide list for the Doctor Panel.
// Optional ?date=YYYY-MM-DD filter.
const getAllAppointments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.date) {
    const day = toUtcMidnight(req.query.date);
    if (!day) {
      return res.status(400).json({ success: false, message: 'date must be YYYY-MM-DD' });
    }
    filter.date = day;
  }

  const appointments = await Appointment.find(filter)
    .sort({ date: 1, timeSlot: 1 })
    .populate('doctorId', DOCTOR_FIELDS)
    .populate('patientId', 'name phone email');

  return res.status(200).json({ success: true, count: appointments.length, data: appointments });
});

// PATCH /api/v1/appointments/:id/cancel  (Owner only)
const cancelAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }

  // Only the patient who booked it may cancel → 403 otherwise
  if (appointment.patientId.toString() !== req.user.id) {
    return res
      .status(403)
      .json({ success: false, message: 'You can only cancel your own appointments' });
  }

  // Cancel is allowed only while the status is "booked" → 400 otherwise
  if (appointment.status !== 'booked') {
    return res.status(400).json({
      success: false,
      message: `Only booked appointments can be cancelled (current status: ${appointment.status})`,
    });
  }

  appointment.status = 'cancelled';
  await appointment.save();
  await appointment.populate('doctorId', DOCTOR_FIELDS);

  return res
    .status(200)
    .json({ success: true, message: 'Appointment cancelled', data: appointment });
});

// PATCH /api/v1/appointments/:id/status  (Doctor)
// Forward-only: booked → checked-in → in-consultation → completed.
// Body: { status: "<next status>" }. Backward or skipped moves → 400.
const updateStatus = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }

  const current = appointment.status;
  const allowedNext = NEXT_STATUS[current];
  // If no status is sent, advance to the next step automatically.
  const requested = (req.body && req.body.status) || allowedNext;

  if (!allowedNext) {
    return res.status(400).json({
      success: false,
      message: `Status cannot change: the appointment is already ${current}`,
    });
  }
  if (requested !== allowedNext) {
    return res.status(400).json({
      success: false,
      message: `Invalid status change ${current} → ${requested}. The only allowed next status is "${allowedNext}".`,
    });
  }

  appointment.status = allowedNext;
  await appointment.save();
  await appointment.populate('doctorId', DOCTOR_FIELDS);
  await appointment.populate('patientId', 'name phone email');

  return res.status(200).json({
    success: true,
    message: `Status updated: ${current} → ${allowedNext}`,
    data: appointment,
  });
});

module.exports = {
  bookAppointment,
  getMyAppointments,
  getAllAppointments,
  cancelAppointment,
  updateStatus,
};
