const mongoose = require('mongoose');
const { mongoUri } = require('./env');

async function connectDb() {
  if (!mongoUri) {
    console.warn('[db] MONGODB_URI not configured. API will run without DB connectivity.');
    return;
  }

  try {
    await mongoose.connect(mongoUri);
    console.info('[db] Connected to MongoDB');
  } catch (error) {
    console.error('[db] MongoDB connection failed', error.message);
    process.exit(1);
  }
}

module.exports = { connectDb };
