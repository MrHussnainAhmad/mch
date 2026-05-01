const mongoose = require('mongoose');

const latecomerSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Latecomer || mongoose.model('Latecomer', latecomerSchema);

