const express = require('express');
const { getDoctors, toggleAvailability } = require('../controllers/doctorController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.get('/', getDoctors); // Public (cached)
router.patch('/:id', authGuard, authorize('doctor'), toggleAvailability); // Doctor

module.exports = router;
