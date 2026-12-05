const mongoose = require('mongoose');

const legalSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    version: { type: String, default: '1.0' },
    effectiveAt: { type: Date, default: Date.now },
    published: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Legal', legalSchema);