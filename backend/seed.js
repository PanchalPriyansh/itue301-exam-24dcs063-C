// Seed script: creates the clinic's doctors and demo login accounts.
// Run with: npm run seed   (safe to run more than once — it upserts)
require('dotenv').config();

const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const doctors = [
  { name: 'Dr. Ananya Mehta', specialization: 'General Physician', consultationFee: 500, isAvailable: true },
  { name: 'Dr. Rohan Desai', specialization: 'Cardiologist', consultationFee: 1200, isAvailable: true },
  { name: 'Dr. Kavya Iyer', specialization: 'Dermatologist', consultationFee: 800, isAvailable: true },
  { name: 'Dr. Arjun Shah', specialization: 'Orthopedic Surgeon', consultationFee: 1000, isAvailable: true },
  { name: 'Dr. Meera Patel', specialization: 'Pediatrician', consultationFee: 650, isAvailable: true },
  // At least one doctor must be unavailable (exam requirement).
  { name: 'Dr. Vikram Joshi', specialization: 'Neurologist', consultationFee: 1500, isAvailable: false },
];

// The doctor login account is created with role "doctor" directly in the
// database here, because the public register endpoint always creates patients.
const users = [
  { name: 'Dr. Ananya Mehta', email: 'doctor@medislot.com', password: 'Doctor@123', phone: '9876500001', role: 'doctor' },
  { name: 'Clinic Admin', email: 'admin@medislot.com', password: 'Admin@123', phone: '9876500002', role: 'admin' },
  { name: 'Riya Sharma', email: 'patient@medislot.com', password: 'Patient@123', phone: '9876500003', role: 'patient' },
];

async function seed() {
  await connectDB();

  for (const doc of doctors) {
    // Upsert by name so doctor _ids stay stable across re-runs.
    await Doctor.findOneAndUpdate({ name: doc.name }, doc, { upsert: true, runValidators: true });
  }
  console.log(`Seeded ${doctors.length} doctors (1 unavailable)`);

  for (const u of users) {
    const password = await bcrypt.hash(u.password, 10);
    await User.findOneAndUpdate(
      { email: u.email },
      { ...u, password },
      { upsert: true, runValidators: true }
    );
    console.log(`Seeded ${u.role.padEnd(7)} account: ${u.email} / ${u.password}`);
  }

  await mongoose.disconnect();
  console.log('Seeding complete.');
}

seed().catch(async (err) => {
  console.error('Seeding failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
