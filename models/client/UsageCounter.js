const mongoose = require('mongoose');

const usageCounterSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    feature: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    count: { type: Number, default: 0 },
    minutes: { type: Number, default: 0 },
  },
  { timestamps: true }
);

usageCounterSchema.index({ user: 1, feature: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('UsageCounter', usageCounterSchema);