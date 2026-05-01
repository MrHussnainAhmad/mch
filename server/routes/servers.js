const express = require('express');
const Server = require('../models/Server');
const Payment = require('../models/Payment');
const User = require('../models/User');
const CouponPoster = require('../models/CouponPoster');
const { requireAuth } = require('../middleware/auth');
const { statusProgress } = require('../utils/status');

const router = express.Router();

router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const [servers, payments, user, poster] = await Promise.all([
      Server.find({ userId: req.user.id }).sort({ createdAt: -1 }).populate('planId').lean(),
      Payment.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .populate({ path: 'orderId', populate: { path: 'planId', select: 'name' } })
      .lean(),
      User.findById(req.user.id).lean(),
      CouponPoster.findById('global').lean(),
    ]);

    const enhanced = servers.map((server) => ({
      ...server,
      progress: statusProgress(server.status),
    }));

    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    const posterItems = Array.isArray(poster?.posters)
      ? poster.posters.filter((item) => item?.active !== false && item?.imageData)
      : poster?.imageData
      ? [{ imageData: poster.imageData, fileName: poster.fileName, updatedAt: poster.updatedAt }]
      : [];

    let couponPoster = null;
    if (req.user.role !== 'admin' && poster?.active && posterItems.length > 0 && user?.couponPosterSeenOn !== todayKey) {
      const selected = [...posterItems].sort((a, b) => {
        const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
        const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
        return bTime - aTime;
      })[0];
      couponPoster = {
        imageData: selected.imageData,
        fileName: selected.fileName,
        updatedAt: selected.updatedAt || poster.updatedAt,
      };
      await User.updateOne({ _id: req.user.id }, { $set: { couponPosterSeenOn: todayKey } });
    }

    res.json({ servers: enhanced, payments, couponPoster });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
