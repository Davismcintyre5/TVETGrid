const mongoose = require('mongoose');

const planSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    price: { type: Number, default: 0 },
    currency: { type: String, default: 'KES' },
    interval: { type: String, enum: ['month', 'year', 'once', 'one_time'], default: 'month' },
    features: {
      aiLimit: { type: Number, default: 100 },
      minutesLimit: { type: Number, default: 120 },
      hostsLimit: { type: Number, default: 3 },
      summary: { type: Boolean, default: false },
      unlimited: { type: Boolean, default: false },
    },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Plan', planSchema);