// Mongoose connection. The URI comes from .env, never from the code.
const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env first.');
  }
  await mongoose.connect(uri);
  console.log('MongoDB connected:', mongoose.connection.host);
}

module.exports = connectDB;
