const mongoose = require('mongoose');

const paymentMethodSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    label: { type: String, required: true },
    mode: { type: String, enum: ['auto', 'manual'], default: 'manual' },
    enabled: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    config: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PaymentMethod', paymentMethodSchema);