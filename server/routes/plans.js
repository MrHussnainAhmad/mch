const express = require('express');
const Plan = require('../models/Plan');
const AppSetting = require('../models/AppSetting');
const Latecomer = require('../models/Latecomer');
const { z } = require('zod');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const plans = await Plan.find({ active: true }).sort({ type: 1, price: 1 }).lean();
    res.json({ plans });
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

const latecomerSchema = z.object({
  email: z.string().trim().email(),
});

router.post('/latecomers', async (req, res, next) => {
  try {
    const { email } = latecomerSchema.parse(req.body);
    await Latecomer.updateOne(
      { email: email.toLowerCase() },
      { $set: { email: email.toLowerCase() } },
      { upsert: true }
    );
    res.status(201).json({ success: true });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
