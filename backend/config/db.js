const mongoose = require('mongoose');

// Connect to MongoDB using the MONGO_URI from .env (never hardcoded).
async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not set. Copy .env.example to .env and fill it in.');
  }

  const conn = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${conn.connection.host} / db "${conn.connection.name}"`);
  return conn;
}

module.exports = connectDB;
