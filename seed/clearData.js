const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

async function clearData() {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mirai_codetrack';
    await mongoose.connect(uri);
    console.log('Connected to MongoDB');

    const collections = await mongoose.connection.db.collections();

    for (let collection of collections) {
      await collection.deleteMany({});
      console.log(`Cleared collection: ${collection.collectionName}`);
    }

    console.log('Database cleared successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error clearing database:', error.message);
    process.exit(1);
  }
}

clearData();
