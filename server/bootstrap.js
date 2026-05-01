const { connectDb } = require('./config/db');
const { ensurePaymentIndexes } = require('./services/paymentIndexMigration');
const { seedDefaultPlans } = require('./services/seedPlans');
const { startExpiryScheduler } = require('./services/expiryScheduler');
const env = require('./config/env');

let initialized = false;
let initPromise = null;

async function initializeServer() {
  if (initialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    await connectDb();
    await ensurePaymentIndexes();
    if (env.mongoUri) {
      await seedDefaultPlans();
      startExpiryScheduler();
    }
    initialized = true;
  })();

  return initPromise;
}

module.exports = { initializeServer };

