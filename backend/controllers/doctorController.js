const Doctor = require('../models/Doctor');
const asyncHandler = require('../utils/asyncHandler');
const { cache, DOCTORS_CACHE_KEY } = require('../utils/cache');

// GET /api/v1/doctors  (Public, cached for 60 seconds)
// X-Cache: HIT  → served from node-cache (memory)
// X-Cache: MISS → served from MongoDB, then stored in the cache
const getDoctors = asyncHandler(async (req, res) => {
  const cached = cache.get(DOCTORS_CACHE_KEY);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.status(200).json(cached);
  }

  const doctors = await Doctor.find().sort({ name: 1 }).lean();
  const payload = { success: true, count: doctors.length, data: doctors };

  cache.set(DOCTORS_CACHE_KEY, payload); // uses the 60s default TTL
  res.set('X-Cache', 'MISS');
  return res.status(200).json(payload);
});

// PATCH /api/v1/doctors/:id  (Doctor only)
// Toggles isAvailable and invalidates the cached doctor list so the next
// GET /doctors is a MISS showing the updated availability.
const toggleAvailability = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id); // invalid id → CastError → 400
  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found' });
  }

  doctor.isAvailable = !doctor.isAvailable;
  await doctor.save();

  cache.del(DOCTORS_CACHE_KEY);

  return res.status(200).json({
    success: true,
    message: `${doctor.name} is now ${doctor.isAvailable ? 'available' : 'unavailable'}`,
    data: doctor,
  });
});

module.exports = { getDoctors, toggleAvailability };
