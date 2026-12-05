const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plan: { type: String, required: true },
    planRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan', default: null },
    status: { type: String, enum: ['pending', 'active', 'expired', 'cancelled'], default: 'pending', index: true },
    startedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null, index: true },
    cancelledAt: { type: Date, default: null },
    lastPayment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', default: null },
    autoRenew: { type: Boolean, default: false },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

subscriptionSchema.index({ user: 1, status: 1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);