const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    serverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Server', required: true },
    billedAmount: { type: Number, default: 0 },
    billedCurrency: { type: String, default: 'USD' },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'USD' },
    lemonOrderId: { type: String, required: true, unique: true },
    lemonCheckoutId: { type: String, default: '' },
    lemonEventId: { type: String, default: '' },
    method: { type: String, default: 'LemonSqueezy' },
    status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
    paidAt: { type: Date, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
