const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: ['.env.local', '.env'] });

const User = require('../models/User');
const { hashPassword } = require('../utils/password');

const ADMIN_EMAIL = process.env.ADMIN_SEED_EMAIL || 'admin@bf.com';
const ADMIN_PASSWORD = process.env.ADMIN_SEED_PASSWORD || '';
const ADMIN_NAME = process.env.ADMIN_SEED_NAME || 'BlockForge Admin';

async function run() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('[admin-seed] Missing MONGODB_URI');
    process.exit(1);
  }
  if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
    console.error('[admin-seed] Missing/weak ADMIN_SEED_PASSWORD (minimum 8 characters)');
    process.exit(1);
  }

  await mongoose.connect(mongoUri);

  const update = {
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    passwordHash: hashPassword(ADMIN_PASSWORD),
    avatar: '',
    role: 'admin',
  };

  await User.updateOne({ email: ADMIN_EMAIL }, { $set: update }, { upsert: true });
  console.info(`[admin-seed] Admin account ensured for ${ADMIN_EMAIL}`);
  await mongoose.disconnect();
}

run().catch(async (error) => {
  console.error('[admin-seed] Failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
