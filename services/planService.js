const Plan = require('../models/admin/Plan');
const logger = require('../utils/logger');

async function list({ activeOnly = false } = {}) {
  const filter = activeOnly ? { active: true } : {};
  return Plan.find(filter).sort({ order: 1, price: 1 }).lean();
}

async function getByName(name) {
  if (!name) return null;
  return Plan.findOne({ name }).lean();
}

async function getBySlug(slug) {
  if (!slug) return null;
  return Plan.findOne({ slug }).lean();
}

async function getById(id) {
  return Plan.findById(id).lean();
}

async function getFreePlan() {
  return Plan.findOne({ name: 'Free' }).lean();
}

async function create(data) {
  const slug = (data.slug || data.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const plan = await Plan.create({ ...data, slug });
  logger.info(`Plan created: ${plan.name}`);
  return plan;
}

async function update(id, data) {
  const plan = await Plan.findByIdAndUpdate(id, data, { new: true });
  if (plan) logger.info(`Plan updated: ${plan.name}`);
  return plan;
}

async function remove(id) {
  return Plan.findByIdAndDelete(id);
}

async function resolveFeatures(planName) {
  const plan = await getByName(planName);
  if (!plan) return null;
  return {
    aiLimit: plan.features?.aiLimit ?? 100,
    minutesLimit: plan.features?.minutesLimit ?? 120,
    hostsLimit: plan.features?.hostsLimit ?? 3,
    summary: !!plan.features?.summary,
    unlimited: !!plan.features?.unlimited,
  };
}

module.exports = {
  list,
  getByName,
  getBySlug,
  getById,
  getFreePlan,
  create,
  update,
  remove,
  resolveFeatures,
};