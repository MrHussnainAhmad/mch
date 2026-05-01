const nodemailer = require('nodemailer');
const { smtpHost, smtpPort, smtpUser, smtpPass, emailFrom } = require('../config/env');

const canSend = Boolean(smtpHost && smtpUser && smtpPass);

const transporter = canSend
  ? nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
    })
  : null;

async function sendEmail({ to, subject, html }) {
  if (!transporter) {
    console.info('[email] SMTP not configured, skipping send:', { to, subject });
    return;
  }
  await transporter.sendMail({ from: emailFrom, to, subject, html });
}

module.exports = { sendEmail };
