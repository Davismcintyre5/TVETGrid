const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, default: '', index: true },
    password: { type: String, required: true, select: false },
    avatarUrl: { type: String, default: '' },
    role: { type: String, enum: ['student'], default: 'student' },
    emailVerified: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', default: null, index: true },
    plan: { type: String, default: 'free' },
    subscription: { type: mongoose.Schema.Types.ObjectId, ref: 'Subscription', default: null },
    lastLoginAt: { type: Date, default: null },
    refreshTokenHash: { type: String, select: false, default: null },
    preferences: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

userSchema.pre('save', async function preSave(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function comparePassword(pw) {
  return bcrypt.compare(pw, this.password);
};

module.exports = mongoose.model('User', userSchema);