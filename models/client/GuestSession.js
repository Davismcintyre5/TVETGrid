const mongoose = require('mongoose');

const guestSessionSchema = new mongoose.Schema(
  {
    meeting: { type: mongoose.Schema.Types.ObjectId, ref: 'Meeting', required: true, index: true },
    displayName: { type: String, required: true },
    identity: { type: String, required: true, unique: true, index: true },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    joinedAt: { type: Date, default: Date.now },
    leftAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

guestSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('GuestSession', guestSessionSchema);