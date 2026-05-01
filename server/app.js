const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const connectMongo = require('connect-mongo');

const env = require('./config/env');
const { errorHandler } = require('./middleware/error');
const { requireSameOriginForCookieAuth } = require('./middleware/security');
const { rateLimit } = require('./middleware/rateLimit');

const authRoutes = require('./routes/auth');
const planRoutes = require('./routes/plans');
const orderRoutes = require('./routes/orders');
const serverRoutes = require('./routes/servers');
const checkoutRoutes = require('./routes/checkout');
const lemonWebhookRoutes = require('./routes/lemonWebhook');
const adminRoutes = require('./routes/admin');

function createApp({ io } = {}) {
  const app = express();
  const MongoStore = connectMongo.default || connectMongo.MongoStore || connectMongo;

  // Keep API handlers safe when realtime transport is not available.
  app.set('io', io || { emit: () => {} });

  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    })
  );
  app.use(helmet());
  app.use(morgan('dev'));
  app.use(cookieParser());
  app.use(requireSameOriginForCookieAuth(env.clientUrl));

  if (env.mongoUri) {
    app.use(
      session({
        secret: env.sessionSecret,
        resave: false,
        saveUninitialized: false,
        store: MongoStore.create({ mongoUrl: env.mongoUri }),
        cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 },
      })
    );
  }

  app.use((req, res, next) => {
    const looksLikeRootWebhook = req.method === 'POST' && req.path === '/' && typeof req.headers['x-signature'] === 'string';
    if (req.originalUrl.startsWith('/api/lemon-webhook') || looksLikeRootWebhook) {
      return express.raw({ type: '*/*' })(req, res, () => {
        req.rawBody = req.body.toString();
        try {
          req.body = JSON.parse(req.rawBody);
        } catch {
          req.body = {};
        }
        if (looksLikeRootWebhook) {
          req.url = '/api/lemon-webhook';
        }
        next();
      });
    }
    return express.json({ limit: '5mb' })(req, res, next);
  });

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 120, keyPrefix: 'auth' }));
  app.use('/api/create-checkout', rateLimit({ windowMs: 10 * 60 * 1000, max: 60, keyPrefix: 'checkout' }));
  app.use('/api/lemon-webhook', rateLimit({ windowMs: 60 * 1000, max: 180, keyPrefix: 'lemon-webhook' }));
  app.use('/api/admin', rateLimit({ windowMs: 15 * 60 * 1000, max: 300, keyPrefix: 'admin' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/plans', planRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/servers', serverRoutes);
  app.use('/api', checkoutRoutes);
  app.use('/api', lemonWebhookRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(errorHandler);

  return app;
}

module.exports = { createApp };

