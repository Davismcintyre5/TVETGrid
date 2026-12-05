const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    invoice: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', default: null, index: true },
    subscription: { type: mongoose.Schema.Types.ObjectId, ref: 'Subscription', default: null },
    method: { type: String, default: 'mpesa' },
    provider: { type: String, default: 'mpesa' },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'KES' },
    status: { type: String, enum: ['pending', 'success', 'failed', 'cancelled'], default: 'pending', index: true },
    reference: { type: String, default: '', index: true },
    receipt: { type: String, default: '' },
    phone: { type: String, default: '' },
    merchantRequestId: { type: String, default: '' },
    checkoutRequestId: { type: String, default: '', index: true },
    resultCode: { type: Number, default: null },
    resultDesc: { type: String, default: '' },
    rawCallback: { type: mongoose.Schema.Types.Mixed, default: null },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

paymentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);