const mongoose = require('mongoose');

module.exports = async function connectDB() {
  try {
    mongoose.set('strictQuery', true);
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mirai_codetrack';
    await mongoose.connect(uri);
    console.log('MongoDB connected');
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
  }
};
