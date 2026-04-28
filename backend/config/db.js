const mongoose = require("mongoose");

// Keeps connection logic out of server.js — cleaner separation
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`DB Connection Error: ${error.message}`);
    process.exit(1); // Kill the process — no point running without DB
  }
};

module.exports = connectDB;