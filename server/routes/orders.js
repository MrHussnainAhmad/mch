const express = require('express');
const { z } = require('zod');
const Order = require('../models/Order');
const Plan = require('../models/Plan');
const Server = require('../models/Server');
const AppSetting = require('../models/AppSetting');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const schema = z.object({
  planId: z.string(),
  serverName: z.string().trim().min(2, 'Server name must be at least 2 characters'),
  edition: z.enum(['Java', 'Bedrock']),
  version: z.string().min(2),
  difficulty: z.enum(['Peaceful', 'Easy', 'Normal', 'Hard']),
  hardcore: z.boolean().optional().default(false),
  maxPlayers: z.number().int().min(1).max(10),
  viewDistance: z.number().int(),
  simulationDistance: z.number().int(),
  onlineMode: z.boolean(),
  seed: z.string().optional().default(''),
  region: z.string(),
  notes: z.union([z.string(), z.undefined()]).transform((value) => (typeof value === 'string' ? value.trim() : '')),
  wantsWorldByEndOfPlan: z.boolean().optional().default(false),
  acceptedLegalTerms: z.boolean(),
}).superRefine((data, ctx) => {
  if (!data.acceptedLegalTerms) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['acceptedLegalTerms'],
      message: 'You must accept Terms, Policies, and Refund Terms before purchase',
    });
  }

  if (data.edition === 'Java') {
    if (data.viewDistance < 3 || data.viewDistance > 32) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['viewDistance'], message: 'Java view distance must be between 3 and 32 chunks' });
    }
    if (data.simulationDistance < 3 || data.simulationDistance > 32) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['simulationDistance'], message: 'Java simulation distance must be between 3 and 32 chunks' });
    }
    return;
  }

  if (data.viewDistance < 5) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['viewDistance'], message: 'Bedrock view distance must be 5 chunks or greater' });
  }
  if (data.simulationDistance < 4 || data.simulationDistance > 12) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['simulationDistance'], message: 'Bedrock tick distance must be between 4 and 12 chunks' });
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      return res.status(403).json({ message: 'Admin accounts cannot purchase servers' });
    }
    const settings = await AppSetting.findById('global').lean();
    const serversLeft = Number(settings?.serversLeft || 0);
    if (serversLeft <= 0) {
      return res.status(409).json({ message: 'We are currently out of servers. Drop your email and we will contact you.' });
    }

    const data = schema.parse(req.body);
    const plan = await Plan.findById(data.planId).lean();
    if (!plan) return res.status(404).json({ message: 'Plan not found' });
    const hasCustomSpec = Number(plan.cpu) === 0 || Number(plan.ram) === 0 || Number(plan.storage) === 0;
    if (hasCustomSpec && !data.notes.trim()) {
      return res.status(400).json({ message: 'This plan has custom specs. Please add details in Notes.' });
    }
    const originalAmount = Number(plan.price);
    const discountAmount = 0;
    const finalAmount = originalAmount;

    const server = await Server.create({
      userId: req.user.id,
      planId: plan._id,
      serverName: data.serverName,
      edition: data.edition,
      version: data.version,
      difficulty: data.difficulty,
      hardcore: data.hardcore,
      maxPlayers: data.maxPlayers,
      viewDistance: data.viewDistance,
      simulationDistance: data.simulationDistance,
      onlineMode: data.onlineMode,
      seed: data.seed,
      region: data.region,
      provider: plan.provider,
      notes: data.notes,
      wantsWorldByEndOfPlan: data.wantsWorldByEndOfPlan,
      status: 'Pending',
    });

    const order = await Order.create({
      userId: req.user.id,
      planId: plan._id,
      serverId: server._id,
      originalAmount,
      discountAmount,
      amount: finalAmount,
      paymentStatus: 'pending',
    });

    await Server.updateOne({ _id: server._id }, { $set: { orderId: order._id } });

    res.status(201).json({
      order: { id: order._id, amount: order.amount, paymentStatus: order.paymentStatus },
      server: { id: server._id, status: server.status },
      plan,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/:orderId/renew', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      return res.status(403).json({ message: 'Admin accounts cannot renew servers' });
    }

    const order = await Order.findOne({ _id: req.params.orderId, userId: req.user.id });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    order.paymentStatus = 'pending';
    await order.save();
    res.json({ success: true, orderId: order._id });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
