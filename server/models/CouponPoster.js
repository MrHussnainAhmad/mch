const mongoose = require('mongoose');

const couponPosterItemSchema = new mongoose.Schema(
  {
    imageData: { type: String, required: true },
    fileName: { type: String, default: 'coupon-poster' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const couponPosterSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'global' },
    posters: { type: [couponPosterItemSchema], default: [] },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.models.CouponPoster || mongoose.model('CouponPoster', couponPosterSchema);
