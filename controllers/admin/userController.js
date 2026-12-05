const User = require('../../models/client/User');
const Subscription = require('../../models/client/Subscription');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { getPagination, paginate } = require('../../utils/paginate');

const list = asyncHandler(async (req, res) => {
  const { page, limit } = getPagination(req.query);
  const filter = {};
  if (req.query.q) {
    const q = String(req.query.q);
    filter.$or = [{ name: { $regex: q, $options: 'i' } }, { email: { $regex: q, $options: 'i' } }];
  }
  if (req.query.plan) filter.plan = req.query.plan;
  if (req.query.active != null) filter.active = req.query.active === 'true';

  const { items, meta } = await paginate(User, filter, {
    page, limit, select: 'name email phone plan active emailVerified lastLoginAt createdAt',
  });
  return res.status(200).json(ApiResponse.ok(items, 'Users', meta));
});

const detail = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).lean();
  if (!user) throw ApiError.notFound('User not found');
  const subscription = await Subscription.findOne({ user: user._id }).sort({ createdAt: -1 }).lean();
  delete user.password;
  return res.status(200).json(ApiResponse.ok({ user, subscription }, 'User'));
});

const update = asyncHandler(async (req, res) => {
  const allowed = ['name', 'phone', 'active', 'emailVerified', 'plan'];
  const patch = {};
  for (const k of allowed) if (k in req.body) patch[k] = req.body[k];
  const user = await User.findByIdAndUpdate(req.params.id, patch, { new: true }).lean();
  if (!user) throw ApiError.notFound('User not found');
  delete user.password;
  return res.status(200).json(ApiResponse.ok(user, 'Updated'));
});

const remove = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  await user.deleteOne();
  return res.status(200).json(ApiResponse.ok(null, 'Deleted'));
});

const grantPlan = asyncHandler(async (req, res) => {
  const { plan, days = 30 } = req.body;
  if (!plan) throw ApiError.badRequest('plan required');
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  const now = new Date();
  const expiresAt = new Date(now.getTime() + Number(days) * 24 * 60 * 60 * 1000);
  const sub = await Subscription.create({
    user: user._id,
    plan,
    status: 'active',
    startedAt: now,
    expiresAt,
    meta: { grantedBy: req.admin.id },
  });
  user.plan = plan;
  user.subscription = sub._id;
  await user.save();
  return res.status(200).json(ApiResponse.ok({ subscription: sub }, 'Plan granted'));
});

module.exports = { list, detail, update, remove, grantPlan };