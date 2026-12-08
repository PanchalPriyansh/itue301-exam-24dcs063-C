const express = require('express');
const {
  bookAppointment,
  getMyAppointments,
  getAllAppointments,
  cancelAppointment,
  updateStatus,
} = require('../controllers/appointmentController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');

const router = express.Router();

// Every appointment route is protected.
router.use(authGuard);

// Pipeline: authGuard → authorize('patient') → validateAppointment → controller
router.post('/', authorize('patient'), validateAppointment, bookAppointment);
router.get('/my', authorize('patient'), getMyAppointments);
router.get('/', authorize('doctor', 'admin'), getAllAppointments);
router.patch('/:id/cancel', cancelAppointment); // owner check inside the controller (403)
router.patch('/:id/status', authorize('doctor'), updateStatus);

module.exports = router;
