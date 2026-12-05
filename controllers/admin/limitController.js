const FeatureLimit = require('../../models/admin/FeatureLimit');
const Plan = require('../../models/admin/Plan');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const limits = await FeatureLimit.find({}).sort({ feature: 1 }).lean();
  return res.status(200).json(ApiResponse.ok(limits, 'Feature limits'));
});

const upsert = asyncHandler(async (req, res) => {
  const { feature, dailyLimit, monthlyLimit, enabled, warningRatio, notes } = req.body;
  if (!feature) throw ApiError.badRequest('feature required');
  const doc = await FeatureLimit.findOneAndUpdate(
    { feature },
    { $set: { dailyLimit, monthlyLimit, enabled, warningRatio, notes } },
    { new: true, upsert: true }
  );
  return res.status(200).json(ApiResponse.ok(doc, 'Limit saved'));
});

const remove = asyncHandler(async (req, res) => {
  const doc = await FeatureLimit.findByIdAndDelete(req.params.id);
  if (!doc) throw ApiError.notFound('Limit not found');
  return res.status(200).json(ApiResponse.ok(null, 'Deleted'));
});

const planLimits = asyncHandler(async (req, res) => {
  const plans = await Plan.find({}).sort({ order: 1 }).lean();
  return res.status(200).json(ApiResponse.ok(plans.map((p) => ({
    id: p._id, name: p.name, slug: p.slug, features: p.features,
  })), 'Plan limits'));
});

const updatePlanLimits = asyncHandler(async (req, res) => {
  const { features } = req.body;
  if (!features) throw ApiError.badRequest('features required');
  const plan = await Plan.findByIdAndUpdate(req.params.id, { features }, { new: true });
  if (!plan) throw ApiError.notFound('Plan not found');
  return res.status(200).json(ApiResponse.ok(plan, 'Plan limits updated'));
});

module.exports = { list, upsert, remove, planLimits, updatePlanLimits };