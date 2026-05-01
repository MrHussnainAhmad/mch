const express = require('express');
const axios = require('axios');
const { z } = require('zod');
const Order = require('../models/Order');
const Plan = require('../models/Plan');
const { requireAuth } = require('../middleware/auth');
const { lemonApiKey, lemonStoreId, lemonCheckoutSuccessUrl } = require('../config/env');

const router = express.Router();

const schema = z.object({
  orderId: z.string().min(1),
});

router.post('/create-checkout', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      return res.status(403).json({ message: 'Admin accounts cannot purchase servers' });
    }

    if (!lemonApiKey || !lemonStoreId) {
      return res.status(500).json({ message: 'Lemon Squeezy is not configured on the server' });
    }

    const { orderId } = schema.parse(req.body);
    const order = await Order.findById(orderId).populate('planId').lean();

    if (!order || order.userId.toString() !== req.user.id) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.paymentStatus !== 'pending') {
      return res.status(400).json({ message: 'Order is not payable' });
    }

    const plan = order.planId || (await Plan.findById(order.planId).lean());
    if (!plan) return res.status(404).json({ message: 'Plan not found' });

    if (!plan.lemonVariantId || String(plan.lemonVariantId).startsWith('replace-')) {
      return res.status(400).json({ message: 'Selected plan is missing a valid Lemon variant mapping' });
    }

    const payload = {
      data: {
        type: 'checkouts',
        attributes: {
          checkout_data: {
            email: req.user.email,
            custom: {
              userId: req.user.id,
              orderId: order._id.toString(),
              planId: plan._id.toString(),
              serverId: order.serverId?.toString() || '',
            },
          },
          checkout_options: {
            embed: false,
            media: false,
            logo: true,
          },
          product_options: {
            redirect_url: lemonCheckoutSuccessUrl,
            receipt_link_url: lemonCheckoutSuccessUrl,
          },
        },
        relationships: {
          store: {
            data: { type: 'stores', id: String(lemonStoreId) },
          },
          variant: {
            data: { type: 'variants', id: String(plan.lemonVariantId) },
          },
        },
      },
    };

    const lemonResponse = await axios.post('https://api.lemonsqueezy.com/v1/checkouts', payload, {
      headers: {
        Authorization: `Bearer ${lemonApiKey}`,
        Accept: 'application/vnd.api+json',
        'Content-Type': 'application/vnd.api+json',
      },
      timeout: 15000,
    });

    const checkoutUrl = lemonResponse.data?.data?.attributes?.url;
    if (!checkoutUrl) {
      return res.status(502).json({ message: 'Lemon checkout URL was not returned' });
    }

    return res.json({ checkoutUrl });
  } catch (error) {
    if (error?.response?.data?.errors?.[0]?.detail) {
      return res.status(400).json({ message: error.response.data.errors[0].detail });
    }
    next(error);
  }
});

module.exports = router;
