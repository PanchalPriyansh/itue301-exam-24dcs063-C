const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const SALT_ROUNDS = 10;

// Shape of a user in API responses — the password hash is never included.
const toPublicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
});

// POST /api/v1/auth/register  (Public)
// Registers a PATIENT. Any "role" sent by the client is ignored on purpose.
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body || {};

  if (!password || typeof password !== 'string' || password.length < 6) {
    return res
      .status(400)
      .json({ success: false, message: 'Password is required and must be at least 6 characters' });
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  // role is hardcoded to 'patient'; schema validation + unique email are
  // handled by Mongoose and mapped to 400/409 by the global error handler.
  const user = await User.create({
    name,
    email,
    phone,
    password: hashedPassword,
    role: 'patient',
  });

  return res.status(201).json({
    success: true,
    message: 'Registration successful. Please log in.',
    user: toPublicUser(user),
  });
});

// POST /api/v1/auth/login  (Public)
// Verifies the password and issues a JWT containing id and role (1h expiry).
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  // password has select:false, so we must ask for it explicitly here.
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');

  const passwordMatches = user ? await bcrypt.compare(password, user.password) : false;
  if (!passwordMatches) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

  return res.status(200).json({
    success: true,
    message: 'Login successful',
    token,
    user: toPublicUser(user),
  });
});

// GET /api/v1/auth/me  (Protected) — returns the logged-in user's profile.
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }
  return res.status(200).json({ success: true, user: toPublicUser(user) });
});

module.exports = { register, login, getMe };
