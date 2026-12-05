const mongoose = require('mongoose');

const featureLimitSchema = new mongoose.Schema(
  {
    feature: { type: String, required: true, unique: true },
    dailyLimit: { type: Number, default: 0 },
    monthlyLimit: { type: Number, default: 0 },
    enabled: { type: Boolean, default: true },
    warningRatio: { type: Number, default: 0.9 },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('FeatureLimit', featureLimitSchema);