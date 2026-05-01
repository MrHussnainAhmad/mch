const express = require('express');
const Server = require('../models/Server');
const Order = require('../models/Order');
const User = require('../models/User');
const Payment = require('../models/Payment');
const AppSetting = require('../models/AppSetting');
const Latecomer = require('../models/Latecomer');
const CouponPoster = require('../models/CouponPoster');
const Coupon = require('../models/Coupon');
const Plan = require('../models/Plan');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { clientUrl } = require('../config/env');
const { computeExpiry } = require('../utils/expiry');
const { sendEmail } = require('../utils/mailer');
const { serverCompleted } = require('../utils/emailTemplates');
const { STATUS_ORDER } = require('../utils/status');

const router = express.Router();
router.use(requireAuth, requireAdmin);
const MAX_LATECOMER_EMAILS_PER_BATCH = 200;
const MAX_POSTER_SIZE_BYTES = 3 * 1024 * 1024;
const MAX_POSTERS = 2;

router.get('/plans', async (req, res, next) => {
  try {
    const plans = await Plan.find({}).sort({ active: -1, price: 1, createdAt: -1 }).lean();
    res.json({ plans });
  } catch (error) {
    next(error);
  }
});

router.post('/plans', async (req, res, next) => {
  try {
    const payload = {
      name: String(req.body?.name || '').trim(),
      type: String(req.body?.type || 'standard').trim(),
      provider: String(req.body?.provider || 'Azure').trim(),
      cpu: Number(req.body?.cpu),
      ram: Number(req.body?.ram),
      storage: Number(req.body?.storage),
      price: Number(req.body?.price),
      currency: String(req.body?.currency || 'USD').trim().toUpperCase(),
      lemonVariantId: String(req.body?.lemonVariantId || '').trim(),
      features: Array.isArray(req.body?.features) ? req.body.features.map((item) => String(item).trim()).filter(Boolean) : [],
      active: req.body?.active !== false,
    };

    if (!payload.name) return res.status(400).json({ message: 'Plan name is required' });
    if (!['standard', 'premium'].includes(payload.type)) return res.status(400).json({ message: 'Type must be standard or premium' });
    if (!['Azure', 'DigitalOcean'].includes(payload.provider)) return res.status(400).json({ message: 'Provider must be Azure or DigitalOcean' });
    if (!Number.isFinite(payload.cpu) || payload.cpu < 0) return res.status(400).json({ message: 'CPU must be 0 or greater' });
    if (!Number.isFinite(payload.ram) || payload.ram < 0) return res.status(400).json({ message: 'RAM must be 0 or greater' });
    if (!Number.isFinite(payload.storage) || payload.storage < 0) return res.status(400).json({ message: 'Storage must be 0 or greater' });
    if (!Number.isFinite(payload.price) || payload.price <= 0) return res.status(400).json({ message: 'Price must be greater than 0' });
    if (!payload.lemonVariantId) return res.status(400).json({ message: 'lemonVariantId is required' });

    const plan = await Plan.create(payload);
    res.status(201).json({ plan });
  } catch (error) {
    next(error);
  }
});

router.patch('/plans/:id', async (req, res, next) => {
  try {
    const current = await Plan.findById(req.params.id).lean();
    if (!current) return res.status(404).json({ message: 'Plan not found' });

    const updates = {};
    const fields = ['name', 'type', 'provider', 'currency', 'lemonVariantId'];
    for (const key of fields) {
      if (key in req.body) updates[key] = String(req.body[key]).trim();
    }
    const nonNegativeFields = ['cpu', 'ram', 'storage'];
    for (const key of nonNegativeFields) {
      if (key in req.body) {
        const value = Number(req.body[key]);
        if (!Number.isFinite(value) || value < 0) return res.status(400).json({ message: `${key} must be 0 or greater` });
        updates[key] = value;
      }
    }
    if ('price' in req.body) {
      const value = Number(req.body.price);
      if (!Number.isFinite(value) || value <= 0) return res.status(400).json({ message: 'price must be greater than 0' });
      updates.price = value;
    }
    if ('active' in req.body) updates.active = Boolean(req.body.active);
    if ('features' in req.body) {
      updates.features = Array.isArray(req.body.features) ? req.body.features.map((item) => String(item).trim()).filter(Boolean) : [];
    }

    if ('type' in updates && !['standard', 'premium'].includes(updates.type)) {
      return res.status(400).json({ message: 'Type must be standard or premium' });
    }
    if ('provider' in updates && !['Azure', 'DigitalOcean'].includes(updates.provider)) {
      return res.status(400).json({ message: 'Provider must be Azure or DigitalOcean' });
    }
    if ('lemonVariantId' in updates && !updates.lemonVariantId) {
      return res.status(400).json({ message: 'lemonVariantId cannot be empty' });
    }

    const nonActiveFields = Object.keys(updates).filter((key) => key !== 'active');
    if (current.active && nonActiveFields.length > 0) {
      return res.status(400).json({ message: 'Deactivate plan before editing details' });
    }

    const plan = await Plan.findByIdAndUpdate(req.params.id, { $set: updates }, { returnDocument: 'after' }).lean();
    res.json({ plan });
  } catch (error) {
    next(error);
  }
});

router.delete('/plans/:id', async (req, res, next) => {
  try {
    const [serverCount, orderCount] = await Promise.all([
      Server.countDocuments({ planId: req.params.id }),
      Order.countDocuments({ planId: req.params.id }),
    ]);

    if (serverCount > 0 || orderCount > 0) {
      return res.status(409).json({
        message: 'Cannot delete plan linked to existing orders/servers. Deactivate and edit instead.',
      });
    }

    const result = await Plan.deleteOne({ _id: req.params.id });
    if (!result.deletedCount) return res.status(404).json({ message: 'Plan not found' });
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.get('/coupons', async (req, res, next) => {
  try {
    const coupons = await Coupon.find({}).sort({ createdAt: -1 }).lean();
    res.json({ coupons });
  } catch (error) {
    next(error);
  }
});

router.post('/coupons', async (req, res, next) => {
  try {
    const code = String(req.body?.code || '').trim().toUpperCase();
    const type = String(req.body?.type || '').trim();
    const value = Number(req.body?.value);
    const maxDiscountRaw = req.body?.maxDiscount;
    const expiresAtRaw = req.body?.expiresAt;

    if (!code) return res.status(400).json({ message: 'Coupon code is required' });
    if (!['percentage', 'fixed'].includes(type)) return res.status(400).json({ message: 'Coupon type must be percentage or fixed' });
    if (!Number.isFinite(value) || value <= 0) return res.status(400).json({ message: 'Coupon value must be greater than 0' });

    let maxDiscount = undefined;
    if (maxDiscountRaw !== undefined && maxDiscountRaw !== null && String(maxDiscountRaw).trim() !== '') {
      maxDiscount = Number(maxDiscountRaw);
      if (!Number.isFinite(maxDiscount) || maxDiscount < 0) {
        return res.status(400).json({ message: 'maxDiscount must be a non-negative number' });
      }
    }

    let expiresAt = undefined;
    if (expiresAtRaw) {
      expiresAt = new Date(expiresAtRaw);
      if (Number.isNaN(expiresAt.getTime())) {
        return res.status(400).json({ message: 'Invalid expiry date' });
      }
    }

    const coupon = await Coupon.create({
      code,
      type,
      value,
      maxDiscount,
      expiresAt,
      active: true,
    });

    res.status(201).json({ coupon });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: 'Coupon code already exists' });
    }
    next(error);
  }
});

function getBase64SizeBytes(dataUrl) {
  const encoded = String(dataUrl).split(',')[1] || '';
  const padding = encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0;
  return Math.floor((encoded.length * 3) / 4) - padding;
}

function normalizePosterItems(doc) {
  if (!doc) return [];
  const fromArray = Array.isArray(doc.posters) ? doc.posters.filter((item) => item?.active !== false && item?.imageData) : [];
  if (fromArray.length) return fromArray;

  // Backward compatibility for old single-poster documents.
  if (doc.imageData) {
    return [
      {
        _id: 'legacy',
        imageData: doc.imageData,
        fileName: doc.fileName || 'coupon-poster',
        active: doc.active !== false,
      },
    ].filter((item) => item.active);
  }
  return [];
}

router.get('/stats', async (req, res, next) => {
  try {
    const [totalUsers, totalOrders, activeServers, expiredServers, pendingRequests, payments] = await Promise.all([
      User.countDocuments(),
      Order.countDocuments(),
      Server.countDocuments({ status: { $nin: ['Expired', 'Cancelled'] } }),
      Server.countDocuments({ status: 'Expired' }),
      Server.countDocuments({ status: { $in: ['Pending', 'Payment Received', 'Processing', 'Creating Server', 'Installing', 'Deploying', 'Almost Ready'] } }),
      Payment.find({ status: 'completed' }).lean(),
    ]);

    const now = new Date();
    const monthlyRevenue = payments
      .filter((p) => {
        const paidAt = new Date(p.paidAt);
        return paidAt.getMonth() === now.getMonth() && paidAt.getFullYear() === now.getFullYear();
      })
      .reduce((sum, p) => sum + p.amount, 0);

    const settings = await AppSetting.findById('global').lean();
    res.json({ totalUsers, totalOrders, activeServers, expiredServers, pendingRequests, monthlyRevenue, payments, serversLeft: Number(settings?.serversLeft || 0) });
  } catch (error) {
    next(error);
  }
});

router.get('/availability', async (req, res, next) => {
  try {
    const settings = await AppSetting.findById('global').lean();
    res.json({ serversLeft: Number(settings?.serversLeft || 0) });
  } catch (error) {
    next(error);
  }
});

router.patch('/availability', async (req, res, next) => {
  try {
    const nextValue = Number(req.body?.serversLeft);
    if (!Number.isFinite(nextValue) || nextValue < 0) {
      return res.status(400).json({ message: 'serversLeft must be a non-negative number' });
    }

    const settings = await AppSetting.findOneAndUpdate(
      { _id: 'global' },
      { $set: { serversLeft: Math.floor(nextValue) } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    ).lean();

    res.json({ serversLeft: Number(settings?.serversLeft || 0) });
  } catch (error) {
    next(error);
  }
});

router.get('/latecomers', async (req, res, next) => {
  try {
    const latecomers = await Latecomer.find({}).sort({ createdAt: -1 }).lean();
    res.json({ latecomers });
  } catch (error) {
    next(error);
  }
});

router.delete('/latecomers/:id', async (req, res, next) => {
  try {
    await Latecomer.deleteOne({ _id: req.params.id });
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.post('/latecomers/notify', async (req, res, next) => {
  try {
    const emails = Array.isArray(req.body?.emails) ? req.body.emails : [];
    const subject = String(req.body?.subject || 'Server slots available again');
    const message = String(req.body?.message || '').trim();
    if (!emails.length) return res.status(400).json({ message: 'Select at least one email' });
    if (!message) return res.status(400).json({ message: 'Message is required' });
    if (emails.length > MAX_LATECOMER_EMAILS_PER_BATCH) {
      return res.status(400).json({ message: `You can send at most ${MAX_LATECOMER_EMAILS_PER_BATCH} emails at once` });
    }

    for (const email of emails) {
      await sendEmail({
        to: String(email).toLowerCase().trim(),
        subject,
        html: `<div style="font-family:Arial,sans-serif"><p>${message.replace(/\n/g, '<br/>')}</p></div>`,
      });
    }

    await Latecomer.deleteMany({ email: { $in: emails.map((email) => String(email).toLowerCase().trim()) } });
    res.json({ success: true, sent: emails.length });
  } catch (error) {
    next(error);
  }
});

router.get('/coupon-poster', async (req, res, next) => {
  try {
    const posterDoc = await CouponPoster.findById('global').lean();
    const posters = posterDoc?.active ? normalizePosterItems(posterDoc) : [];
    res.json({ posters });
  } catch (error) {
    next(error);
  }
});

router.put('/coupon-poster', async (req, res, next) => {
  try {
    const imageData = String(req.body?.imageData || '').trim();
    const fileName = String(req.body?.fileName || 'coupon-poster').trim() || 'coupon-poster';

    if (!imageData) return res.status(400).json({ message: 'Poster image is required' });
    if (!/^data:image\/(png|jpe?g|webp);base64,/i.test(imageData)) {
      return res.status(400).json({ message: 'Poster must be PNG, JPG, or WEBP data URL' });
    }

    const sizeBytes = getBase64SizeBytes(imageData);
    if (sizeBytes <= 0 || sizeBytes > MAX_POSTER_SIZE_BYTES) {
      return res.status(400).json({ message: 'Poster size must be between 1 byte and 3 MB' });
    }

    const posterDoc = await CouponPoster.findById('global').lean();
    const existing = normalizePosterItems(posterDoc);
    if (existing.length >= MAX_POSTERS) {
      return res.status(400).json({ message: `You can upload at most ${MAX_POSTERS} posters` });
    }

    await CouponPoster.findOneAndUpdate(
      { _id: 'global' },
      {
        $set: { active: true },
        $push: { posters: { imageData, fileName, active: true } },
      },
      { upsert: true, setDefaultsOnInsert: true }
    );

    const updated = await CouponPoster.findById('global').lean();
    res.json({ posters: normalizePosterItems(updated) });
  } catch (error) {
    next(error);
  }
});

router.delete('/coupon-poster', async (req, res, next) => {
  try {
    const posterId = String(req.query?.posterId || '').trim();
    if (!posterId) {
      await CouponPoster.deleteOne({ _id: 'global' });
      return res.json({ success: true, posters: [] });
    }

    await CouponPoster.updateOne(
      { _id: 'global' },
      { $pull: { posters: { _id: posterId } } }
    );
    const updated = await CouponPoster.findById('global').lean();
    const posters = normalizePosterItems(updated);
    if (!posters.length) {
      await CouponPoster.deleteOne({ _id: 'global' });
    }
    res.json({ success: true, posters });
  } catch (error) {
    next(error);
  }
});

router.get('/servers', async (req, res, next) => {
  try {
    const { status, provider, q } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (provider) filter.provider = provider;
    if (q) filter.$or = [{ serverName: { $regex: q, $options: 'i' } }, { region: { $regex: q, $options: 'i' } }];

    const servers = await Server.find(filter).sort({ createdAt: -1 }).populate('userId').populate('planId').lean();
    res.json({ servers });
  } catch (error) {
    next(error);
  }
});

router.patch('/servers/:id/status', async (req, res, next) => {
  try {
    const { status, details } = req.body;
    if (!STATUS_ORDER.includes(status)) {
      return res.status(400).json({ message: 'Invalid server status' });
    }
    const server = await Server.findById(req.params.id);
    if (!server) return res.status(404).json({ message: 'Server not found' });

    server.status = status;

    if (details) {
      server.serverIP = details.serverIP || server.serverIP;
      server.port = details.port ? Number(details.port) : server.port;
      server.panelURL = details.panelURL || server.panelURL;
      server.username = details.username || server.username;
      server.password = details.password || server.password;
    }

    if (status === 'Complete') {
      if (!server.serverIP || !String(server.serverIP).trim()) {
        return res.status(400).json({ message: 'Server IP is required before marking Complete' });
      }
      if (!Number.isInteger(server.port) || server.port < 1 || server.port > 65535) {
        return res.status(400).json({ message: 'Valid server port is required before marking Complete' });
      }

      server.completedAt = new Date();
      if (!server.paymentDate) {
        const now = new Date();
        server.paymentDate = now;
        server.expiryDate = computeExpiry(now);
      }
    }

    await server.save();

    if (status === 'Complete') {
      const user = await User.findById(server.userId).lean();
      if (user) {
        const email = serverCompleted({
          name: user.name,
          serverName: server.serverName,
          serverIP: server.serverIP,
          port: server.port,
          panelURL: server.panelURL,
          username: server.username,
          dashboardUrl: `${clientUrl}/dashboard`,
        });
        await sendEmail({ to: user.email, ...email });
      }
    }

    req.app.get('io')?.emit('status:updated', { serverId: server._id.toString(), status: server.status });

    res.json({ server });
  } catch (error) {
    next(error);
  }
});

router.post('/servers/:id/renew', async (req, res, next) => {
  try {
    const server = await Server.findById(req.params.id);
    if (!server) return res.status(404).json({ message: 'Server not found' });
    const base = server.expiryDate && new Date(server.expiryDate) > new Date() ? new Date(server.expiryDate) : new Date();
    server.expiryDate = computeExpiry(base);
    if (server.status === 'Expired') server.status = 'Complete';
    await server.save();
    res.json({ server });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
