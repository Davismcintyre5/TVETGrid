const User = require('../../models/client/User');
const {
  signEmailVerify,
  signPasswordReset,
  generateTokens,
  signAccess,
} = require('../../utils/generateToken');
const {
  verifyRefresh,
  verifyEmailVerify,
  verifyPasswordReset,
} = require('../../utils/verifyToken');
const { dispatchEmail } = require('../../utils/dispatch');
const { env } = require('../../config/env');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { isEmail, isPhoneKE, normalizePhoneKE, isStrongPassword } = require('../../utils/validators');
const logger = require('../../utils/logger');

const signup = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;
  if (!email || !password) throw ApiError.badRequest('email and password required');
  if (!isEmail(email)) throw ApiError.badRequest('Invalid email');
  if (!isStrongPassword(password)) throw ApiError.badRequest('Password must be 8+ chars with letters and numbers');
  if (phone && !isPhoneKE(phone)) throw ApiError.badRequest('Invalid phone');

  if (await User.exists({ email: String(email).toLowerCase() })) {
    throw ApiError.conflict('Email already registered');
  }

  const user = await User.create({
    name: name || '',
    email: String(email).toLowerCase(),
    phone: phone ? normalizePhoneKE(phone) : '',
    password,
  });

  const token = signEmailVerify({ id: user._id.toString(), email: user.email });
  const verifyUrl = `${env.app.appUrl}/verify-email?token=${token}`;

  dispatchEmail('emailVerification', user.email, { name: user.name, verifyUrl });

  return res.status(201).json(ApiResponse.created({
    id: user._id, email: user.email, emailVerified: user.emailVerified,
  }, 'Account created. Check your email to verify.'));
});

const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;
  if (!token) throw ApiError.badRequest('token required');

  let payload;
  try {
    payload = verifyEmailVerify(token);
  } catch (err) {
    logger.warn(`verifyEmail rejected: ${err.name}: ${err.message} (len=${String(token).length})`);
    throw ApiError.badRequest('Invalid or expired token');
  }

  const user = await User.findById(payload.id);
  if (!user) throw ApiError.notFound('User not found');
  if (user.emailVerified) {
    return res.status(200).json(ApiResponse.ok(null, 'Already verified'));
  }
  user.emailVerified = true;
  await user.save();
  dispatchEmail('welcome', user.email, { name: user.name, appUrl: env.app.appUrl });
  logger.info(`Email verified: ${user.email}`);
  return res.status(200).json(ApiResponse.ok(null, 'Email verified'));
});

const resendVerification = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) throw ApiError.badRequest('email required');
  const user = await User.findOne({ email: String(email).toLowerCase() });
  if (!user) {
    return res.status(200).json(ApiResponse.ok(null, 'If registered, an email was sent'));
  }
  if (user.emailVerified) {
    return res.status(200).json(ApiResponse.ok(null, 'Already verified'));
  }
  const token = signEmailVerify({ id: user._id.toString(), email: user.email });
  const verifyUrl = `${env.app.appUrl}/verify-email?token=${token}`;
  dispatchEmail('emailVerification', user.email, { name: user.name, verifyUrl });
  return res.status(200).json(ApiResponse.ok(null, 'Verification email sent'));
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw ApiError.badRequest('email and password required');

  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user) throw ApiError.unauthorized('Invalid credentials');
  if (!user.active) throw ApiError.forbidden('Account disabled');

  const ok = await user.comparePassword(password);
  if (!ok) throw ApiError.unauthorized('Invalid credentials');
  if (!user.emailVerified) throw ApiError.forbidden('Verify your email first');

  const tokens = generateTokens({ id: user._id.toString(), email: user.email, role: 'student' });
  user.lastLoginAt = new Date();
  user.refreshTokenHash = tokens.refreshToken.slice(-20);
  await user.save();

  return res.status(200).json(ApiResponse.ok({
    user: { id: user._id, name: user.name, email: user.email, avatarUrl: user.avatarUrl, plan: user.plan },
    ...tokens,
  }, 'Logged in'));
});

const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw ApiError.badRequest('refreshToken required');
  let payload;
  try {
    payload = verifyRefresh(refreshToken);
  } catch {
    throw ApiError.unauthorized('Invalid refresh token');
  }
  const user = await User.findById(payload.id);
  if (!user || !user.active) throw ApiError.unauthorized('Invalid refresh token');
  const accessToken = signAccess({ id: user._id.toString(), email: user.email, role: 'student' });
  return res.status(200).json(ApiResponse.ok({ accessToken }, 'Refreshed'));
});

const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    try {
      const payload = verifyRefresh(refreshToken);
      await User.updateOne({ _id: payload.id }, { $set: { refreshTokenHash: null } });
    } catch {}
  }
  return res.status(200).json(ApiResponse.ok(null, 'Logged out'));
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) throw ApiError.badRequest('email required');
  const user = await User.findOne({ email: String(email).toLowerCase() });
  if (user) {
    const token = signPasswordReset({ id: user._id.toString(), email: user.email });
    const resetUrl = `${env.app.appUrl}/reset-password?token=${token}`;
    dispatchEmail('passwordReset', user.email, { name: user.name, resetUrl });
  }
  return res.status(200).json(ApiResponse.ok(null, 'If registered, an email was sent'));
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) throw ApiError.badRequest('token and newPassword required');
  if (!isStrongPassword(newPassword)) throw ApiError.badRequest('Password must be 8+ chars with letters and numbers');

  let payload;
  try {
    payload = verifyPasswordReset(token);
  } catch {
    throw ApiError.badRequest('Invalid or expired token');
  }
  const user = await User.findById(payload.id);
  if (!user) throw ApiError.notFound('User not found');

  user.password = newPassword;
  user.refreshTokenHash = null;
  await user.save();
  dispatchEmail('passwordChanged', user.email, { name: user.name, at: new Date().toISOString() });
  return res.status(200).json(ApiResponse.ok(null, 'Password reset'));
});

module.exports = { signup, verifyEmail, resendVerification, login, refresh, logout, forgotPassword, resetPassword };