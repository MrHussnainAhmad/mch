const mongoose = require('mongoose');

const planSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    type: { type: String, enum: ['standard', 'premium'], required: true },
    provider: { type: String, enum: ['Azure', 'DigitalOcean'], required: true },
    cpu: { type: Number, required: true },
    ram: { type: Number, required: true },
    storage: { type: Number, required: true },
    price: { type: Number, required: true },
    currency: { type: String, default: 'USD' },
    lemonVariantId: { type: String, default: '', index: true },
    features: [{ type: String }],
    active: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = mongoose.models.Plan || mongoose.model('Plan', planSchema);
