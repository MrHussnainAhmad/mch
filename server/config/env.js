const dotenv = require('dotenv');

dotenv.config({ path: ['.env.local', '.env'] });

const required = ['MONGODB_URI', 'SESSION_SECRET', 'JWT_SECRET'];

for (const key of required) {
  if (!process.env[key]) {
    // Keep startup friendly in development while still warning loudly.
    console.warn(`[env] Missing ${key}. Some features may not work until configured.`);
  }
}

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const sessionSecret = process.env.SESSION_SECRET || 'dev-session-secret';
const jwtSecret = process.env.JWT_SECRET || 'dev-jwt-secret';

if (isProduction) {
  const missingInProd = required.filter((key) => !process.env[key]);
  if (missingInProd.length) {
    throw new Error(`[env] Missing required production env vars: ${missingInProd.join(', ')}`);
  }
  if (sessionSecret === 'dev-session-secret' || jwtSecret === 'dev-jwt-secret') {
    throw new Error('[env] Refusing to start production with default SESSION_SECRET/JWT_SECRET');
  }
}

module.exports = {
  nodeEnv,
  port: Number(process.env.API_PORT || 4000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  mongoUri: process.env.MONGODB_URI || '',
  sessionSecret,
  jwtSecret,
  adminEmails: (process.env.ADMIN_EMAILS || 'admin@bf.com')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
  lemonApiKey: process.env.LEMON_API_KEY || '',
  lemonStoreId: process.env.LEMON_STORE_ID || '',
  lemonWebhookSecret: process.env.LEMON_WEBHOOK_SECRET || '',
  lemonCheckoutSuccessUrl: process.env.LEMON_CHECKOUT_SUCCESS_URL || `${process.env.CLIENT_URL || 'http://localhost:3000'}/payment/success`,
  emailFrom: process.env.EMAIL_FROM || 'noreply@blockforge.gg',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
};
