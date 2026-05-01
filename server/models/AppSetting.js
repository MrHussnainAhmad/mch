const mongoose = require('mongoose');

const appSettingSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'global' },
    serversLeft: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.models.AppSetting || mongoose.model('AppSetting', appSettingSchema);

