const Plan = require('../../models/admin/Plan');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const planService = require('../../services/planService');

const list = asyncHandler(async (req, res) => {
  const plans = await planService.list();
  return res.status(200).json(ApiResponse.ok(plans, 'Plans'));
});

const detail = asyncHandler(async (req, res) => {
  const plan = await Plan.findById(req.params.id).lean();
  if (!plan) throw ApiError.notFound('Plan not found');
  return res.status(200).json(ApiResponse.ok(plan, 'Plan'));
});

const create = asyncHandler(async (req, res) => {
  const { name, price, currency, interval, features, description, order } = req.body;
  if (!name) throw ApiError.badRequest('name required');
  if (await Plan.exists({ name })) throw ApiError.conflict('Plan name already exists');
  const plan = await planService.create({ name, price, currency, interval, features, description, order });
  return res.status(201).json(ApiResponse.created(plan, 'Plan created'));
});

const update = asyncHandler(async (req, res) => {
  const plan = await planService.update(req.params.id, req.body);
  if (!plan) throw ApiError.notFound('Plan not found');
  return res.status(200).json(ApiResponse.ok(plan, 'Plan updated'));
});

const remove = asyncHandler(async (req, res) => {
  const plan = await planService.getById(req.params.id);
  if (!plan) throw ApiError.notFound('Plan not found');
  if (plan.name === 'Free') throw ApiError.badRequest('Free plan cannot be deleted');
  await planService.remove(req.params.id);
  return res.status(200).json(ApiResponse.ok(null, 'Plan deleted'));
});

module.exports = { list, detail, create, update, remove };