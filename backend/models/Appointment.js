const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES, APPOINTMENT_STATUSES } = require('../config/constants');

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: [true, 'Appointment number is required'],
      unique: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient is required'],
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor is required'],
    },
    date: {
      type: Date, // stored at midnight UTC
      required: [true, 'Appointment date is required'],
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
      enum: { values: TIME_SLOTS, message: '{VALUE} is not an allowed time slot' },
    },
    visitType: {
      type: String,
      enum: { values: VISIT_TYPES, message: '{VALUE} is not a valid visit type' },
      default: 'in-person',
    },
    fee: {
      type: Number,
      required: true,
      min: [0, 'Fee cannot be negative'],
    },
    status: {
      type: String,
      enum: { values: APPOINTMENT_STATUSES, message: '{VALUE} is not a valid status' },
      default: 'booked',
    },
  },
  { timestamps: true }
);

// Speeds up the slot-clash check (doctor + date + slot).
// Deliberately NOT unique: a cancelled slot must be bookable again.
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });

// Speeds up "my appointments, newest first".
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
