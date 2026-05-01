const express = require('express');
const crypto = require('crypto');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Server = require('../models/Server');
const User = require('../models/User');
const Plan = require('../models/Plan');
const AppSetting = require('../models/AppSetting');
const { lemonWebhookSecret, clientUrl } = require('../config/env');
const { computeExpiry } = require('../utils/expiry');
const { sendEmail } = require('../utils/mailer');
const { paymentConfirmation } = require('../utils/emailTemplates');

const router = express.Router();

function verifySignature(rawBody, signature) {
  if (!lemonWebhookSecret) return false;
  if (typeof signature !== 'string' || !signature) return false;

  const normalizedSignature = signature.startsWith('sha256=') ? signature.slice('sha256='.length) : signature;
  const expected = crypto.createHmac('sha256', lemonWebhookSecret).update(rawBody).digest('hex');
  const expectedBuffer = Buffer.from(expected, 'utf8');
  const signatureBuffer = Buffer.from(normalizedSignature, 'utf8');

  if (expectedBuffer.length !== signatureBuffer.length) return false;
  return crypto.timingSafeEqual(expectedBuffer, signatureBuffer);
}

async function enqueueProvisioning(serverId) {
  // Placeholder queue hook; asynchronous by design so webhook remains fast/reliable.
  setImmediate(() => {
    console.info(`[provisioning] queued server ${serverId}`);
  });
}

router.post('/lemon-webhook', async (req, res, next) => {
  try {
    const signature = req.headers['x-signature'];
    if (!verifySignature(req.rawBody || '', signature)) {
      console.warn('[lemon-webhook] signature verification failed');
      return res.status(401).json({ message: 'Invalid Lemon webhook signature' });
    }

    const payload = req.body;
    const eventName = payload?.meta?.event_name;
    console.info(`[lemon-webhook] received event: ${eventName || 'unknown'}`);

    if (!['order_created', 'order_completed'].includes(eventName)) {
      return res.json({ received: true, skipped: true });
    }

    res.json({ received: true, accepted: true });

    setImmediate(async () => {
      try {
        const attributes = payload?.data?.attributes || {};
        const custom = payload?.meta?.custom_data || attributes?.first_order_item?.custom || attributes?.custom_data || {};
        const orderId = String(custom.orderId || '').trim();
        const customUserId = String(custom.userId || '').trim();
        const customPlanId = String(custom.planId || '').trim();
        const customServerId = String(custom.serverId || '').trim();
        const lemonOrderId = String(payload?.data?.id || attributes?.order_number || '');
        const lemonCheckoutId = String(attributes?.identifier || '');
        const lemonEventId = String(payload?.meta?.webhook_event_id || payload?.meta?.event_name || lemonOrderId);
        const variantId = String(attributes?.first_order_item?.variant_id || '');

        if (!lemonOrderId) {
          console.warn('[lemon-webhook] missing Lemon order id in payload; skipping');
          return;
        }

        const isPaid = eventName === 'order_created' || eventName === 'order_completed' || attributes?.status === 'paid';
        if (!isPaid) return;

        let order = orderId ? await Order.findById(orderId) : null;
        if (!order) {
          const userEmail = String(attributes?.user_email || '').toLowerCase().trim();
          const fallbackVariantId = String(attributes?.first_order_item?.variant_id || '');
          if (userEmail && fallbackVariantId) {
            const user = await User.findOne({ email: userEmail }).lean();
            const plan = await Plan.findOne({ lemonVariantId: fallbackVariantId }).lean();
            if (user && plan) {
              const matched = await Order.findOne({
                userId: user._id,
                planId: plan._id,
                paymentStatus: { $ne: 'completed' },
              }).sort({ createdAt: -1 }).lean();
              if (matched) {
                order = await Order.findById(matched._id);
                console.warn(`[lemon-webhook] fallback matched order=${order._id.toString()} via user+variant`);
              }
            }
          }
        }
        if (!order) {
          console.warn('[lemon-webhook] no matching order found; skipping');
          return;
        }

        if (customUserId && customUserId !== order.userId.toString()) {
          console.warn(`[lemon-webhook] metadata user mismatch custom=${customUserId} order=${order.userId.toString()}`);
        }
        if (customPlanId && customPlanId !== order.planId.toString()) {
          console.warn(`[lemon-webhook] metadata plan mismatch custom=${customPlanId} order=${order.planId.toString()}`);
        }
        if (customServerId && customServerId !== order.serverId.toString()) {
          console.warn(`[lemon-webhook] metadata server mismatch custom=${customServerId} order=${order.serverId.toString()}`);
        }

        const server = await Server.findById(order.serverId);
        if (!server) {
          console.warn(`[lemon-webhook] server not found for order=${order._id.toString()}; skipping`);
          return;
        }

        if (variantId) {
          const plan = await Plan.findById(order.planId).lean();
          if (!plan || String(plan.lemonVariantId || '') !== variantId) {
            console.warn(`[lemon-webhook] variant mismatch webhook=${variantId} plan=${String(plan?.lemonVariantId || '')}`);
          }
        }

        const chargedAmount = Number(attributes?.total || 0) / 100;
        const chargedCurrency = String(attributes?.currency || 'USD').toUpperCase();
        const amount = Number(order.amount || 0);
        const currency = 'USD';
        const paymentDate = new Date(attributes?.updated_at || Date.now());
        const expiryDate = computeExpiry(paymentDate);

        let createdNewPaymentRecord = false;
        let payment;
        try {
          payment = await Payment.create({
            userId: order.userId,
            orderId: order._id,
            serverId: server._id,
            billedAmount: chargedAmount,
            billedCurrency: chargedCurrency,
            amount,
            currency,
            lemonOrderId,
            lemonCheckoutId,
            lemonEventId,
            method: 'LemonSqueezy',
            status: 'completed',
            paidAt: paymentDate,
          });
          createdNewPaymentRecord = true;
        } catch (error) {
          if (error?.code !== 11000) throw error;
          payment = await Payment.findOneAndUpdate(
            { lemonOrderId },
            {
              userId: order.userId,
              orderId: order._id,
              serverId: server._id,
              billedAmount: chargedAmount,
              billedCurrency: chargedCurrency,
              amount,
              currency,
              lemonCheckoutId,
              lemonEventId,
              method: 'LemonSqueezy',
              status: 'completed',
              paidAt: paymentDate,
            },
            { returnDocument: 'after' }
          );
        }

        const completionUpdate = await Order.updateOne(
          { _id: order._id, paymentStatus: { $ne: 'completed' } },
          { $set: { paymentStatus: 'completed' } }
        );
        const transitionedToCompleted = completionUpdate.modifiedCount === 1;
        const slotCountUpdate = await Order.updateOne(
          { _id: order._id, slotCounted: { $ne: true } },
          { $set: { slotCounted: true } }
        );
        const slotCountMarkedNow = slotCountUpdate.modifiedCount === 1;

        console.info(`[lemon-webhook] payment linked: order=${order._id.toString()} lemonOrder=${lemonOrderId}`);
        req.app.get('io')?.emit('payment:updated', { orderId: order._id.toString(), paymentId: payment?._id?.toString?.() || '' });

        if (server.status !== 'ACTIVE' && server.status !== 'Complete') {
          server.status = 'ACTIVE';
          if (!server.serverIP) {
            server.serverIP = `pending-${server._id.toString().slice(-6)}.blockforge.local`;
          }
          if (!server.port) {
            server.port = 25565;
          }
          server.paymentDate = paymentDate;
          server.expiryDate = expiryDate;
          await server.save();
          await enqueueProvisioning(server._id.toString());
          req.app.get('io')?.emit('status:updated', { serverId: server._id.toString(), status: server.status });
        }

        if (createdNewPaymentRecord) {
          await AppSetting.updateOne(
            { _id: 'global' },
            { $inc: { serversLeft: -1 }, $setOnInsert: { serversLeft: 0 } },
            { upsert: true }
          );
          await AppSetting.updateOne({ _id: 'global', serversLeft: { $lt: 0 } }, { $set: { serversLeft: 0 } });
          console.info(
            `[lemon-webhook] decremented serversLeft for order=${order._id.toString()} slotCountedNow=${slotCountMarkedNow} newPayment=${createdNewPaymentRecord} transitioned=${transitionedToCompleted}`
          );
        } else {
          console.info(
            `[lemon-webhook] skipped serversLeft decrement for order=${order._id.toString()} slotCountedNow=${slotCountMarkedNow} newPayment=${createdNewPaymentRecord} transitioned=${transitionedToCompleted}`
          );
        }

        const user = await User.findById(order.userId).lean();
        if (user && payment) {
          const email = paymentConfirmation({
            name: user.name,
            serverName: server.serverName,
            amount: payment.amount,
            currency: payment.currency,
            transactionId: payment.lemonOrderId,
            paymentDate: payment.paidAt,
            expiryDate: server.expiryDate,
            dashboardUrl: `${clientUrl}/dashboard`,
          });
          await sendEmail({ to: user.email, ...email }).catch((err) => {
            console.error('[lemon-webhook] payment email send failed:', err?.message || err);
          });
        }
      } catch (bgError) {
        console.error('[lemon-webhook] background processing error:', bgError?.message || bgError);
      }
    });
    return;
  } catch (error) {
    next(error);
  }
});

module.exports = router;
