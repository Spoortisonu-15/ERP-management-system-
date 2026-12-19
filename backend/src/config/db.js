const mongoose = require('mongoose');

/**
 * Connect to MongoDB using Mongoose.
 * @param {string} [uri] Optional MongoDB connection string override.
 */
const connectDB = async (uri) => {
  const mongoUri = uri || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/erp_management_system';
  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB Connected: ${conn.connection.host}`);
  return conn;
};

module.exports = connectDB;
