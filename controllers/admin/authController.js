const Admin = require('../../models/admin/Admin');
const { generateTokens } = require('../../utils/generateToken');
const { verifyRefresh } = require('../../utils/verifyToken');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const logger = require('../../utils/logger');

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw ApiError.badRequest('email and password required');

  const admin = await Admin.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!admin) throw ApiError.unauthorized('Invalid credentials');
  if (!admin.active) throw ApiError.forbidden('Account disabled');

  const ok = await admin.comparePassword(password);
  if (!ok) throw ApiError.unauthorized('Invalid credentials');

  const tokens = generateTokens({ id: admin._id.toString(), email: admin.email, role: admin.role });
  admin.lastLoginAt = new Date();
  admin.refreshTokenHash = tokens.refreshToken.slice(-20);
  await admin.save();

  logger.info(`Admin login: ${admin.email}`);
  return res.status(200).json(ApiResponse.ok({
    admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role },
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
  const admin = await Admin.findById(payload.id).select('+refreshTokenHash');
  if (!admin || !admin.active) throw ApiError.unauthorized('Invalid refresh token');

  if (!admin.refreshTokenHash || !refreshToken.endsWith(admin.refreshTokenHash)) {
    throw ApiError.unauthorized('Refresh token revoked');
  }

  const tokens = generateTokens({ id: admin._id.toString(), email: admin.email, role: admin.role });
  admin.refreshTokenHash = tokens.refreshToken.slice(-20);
  await admin.save();
  return res.status(200).json(ApiResponse.ok(tokens, 'Refreshed'));
});

const me = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.admin.id).lean();
  if (!admin) throw ApiError.notFound('Admin not found');
  return res.status(200).json(ApiResponse.ok({
    id: admin._id,
    name: admin.name,
    email: admin.email,
    phone: admin.phone,
    role: admin.role,
    lastLoginAt: admin.lastLoginAt,
  }, 'Profile'));
});

const logout = asyncHandler(async (req, res) => {
  await Admin.updateOne({ _id: req.admin.id }, { $set: { refreshTokenHash: null } });
  return res.status(200).json(ApiResponse.ok(null, 'Logged out'));
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) throw ApiError.badRequest('currentPassword and newPassword required');
  if (String(newPassword).length < 8) throw ApiError.badRequest('newPassword must be at least 8 chars');

  const admin = await Admin.findById(req.admin.id).select('+password');
  if (!admin) throw ApiError.notFound('Admin not found');
  const ok = await admin.comparePassword(currentPassword);
  if (!ok) throw ApiError.unauthorized('Current password is incorrect');

  admin.password = newPassword;
  await admin.save();
  logger.info(`Admin password changed: ${admin.email}`);
  return res.status(200).json(ApiResponse.ok(null, 'Password changed'));
});

module.exports = { login, refresh, me, logout, changePassword };