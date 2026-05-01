const cron = require('node-cron');
const Server = require('../models/Server');
const User = require('../models/User');
const { clientUrl } = require('../config/env');
const { daysRemaining } = require('../utils/expiry');
const { sendEmail } = require('../utils/mailer');
const { expiryReminder, expiredNotice } = require('../utils/emailTemplates');

async function runExpirySweep() {
  const activeServers = await Server.find({ status: { $nin: ['Expired', 'Cancelled'] }, expiryDate: { $exists: true } }).lean();

  for (const server of activeServers) {
    const remaining = daysRemaining(server.expiryDate);
    const user = await User.findById(server.userId).lean();
    if (!user) continue;

    if (remaining <= 0) {
      await Server.updateOne({ _id: server._id }, { $set: { status: 'Expired' } });
      const email = expiredNotice({
        name: user.name,
        serverName: server.serverName,
        expiryDate: server.expiryDate,
        dashboardUrl: `${clientUrl}/dashboard`,
      });
      await sendEmail({ to: user.email, ...email });
      continue;
    }

    if (remaining === 5 || remaining === 2) {
      const email = expiryReminder({
        name: user.name,
        serverName: server.serverName,
        days: remaining,
        expiryDate: server.expiryDate,
        dashboardUrl: `${clientUrl}/dashboard`,
      });
      await sendEmail({ to: user.email, ...email });
    }
  }
}

function startExpiryScheduler() {
  cron.schedule('0 */6 * * *', () => {
    runExpirySweep().catch((error) => console.error('[expiry] sweep failed', error));
  });
}

module.exports = { startExpiryScheduler, runExpirySweep };
