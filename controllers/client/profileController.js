const User = require('../../models/client/User');
const uploadService = require('../../services/uploadService');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).lean();
  if (!user) throw ApiError.notFound('User not found');
  delete user.password;
  delete user.refreshTokenHash;
  return res.status(200).json(ApiResponse.ok(user, 'Profile'));
});

const update = asyncHandler(async (req, res) => {
  const allowed = ['name', 'phone', 'preferences'];
  const patch = {};
  for (const k of allowed) if (k in req.body) patch[k] = req.body[k];
  const user = await User.findByIdAndUpdate(req.user.id, patch, { new: true }).lean();
  if (!user) throw ApiError.notFound('User not found');
  delete user.password;
  delete user.refreshTokenHash;
  return res.status(200).json(ApiResponse.ok(user, 'Profile updated'));
});

const avatar = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('file required');
  const upload = await uploadService.uploadAvatar(req.file.buffer, { userId: req.user.id });
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { avatarUrl: upload.url },
    { new: true }
  ).lean();
  delete user.password;
  return res.status(200).json(ApiResponse.ok(user, 'Avatar updated'));
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) throw ApiError.badRequest('currentPassword and newPassword required');
  if (String(newPassword).length < 8) throw ApiError.badRequest('newPassword must be at least 8 chars');
  const user = await User.findById(req.user.id).select('+password');
  if (!user) throw ApiError.notFound('User not found');
  const ok = await user.comparePassword(currentPassword);
  if (!ok) throw ApiError.unauthorized('Current password is incorrect');
  user.password = newPassword;
  await user.save();
  return res.status(200).json(ApiResponse.ok(null, 'Password changed'));
});

module.exports = { me, update, avatar, changePassword };