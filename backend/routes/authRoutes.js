const express = require('express');
const { register, login, getMe } = require('../controllers/authController');
const authGuard = require('../middleware/authGuard');

const router = express.Router();

router.post('/register', register); // Public
router.post('/login', login); // Public
router.get('/me', authGuard, getMe); // Protected

module.exports = router;
