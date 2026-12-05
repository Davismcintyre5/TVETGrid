const mongoose = require('mongoose');
const PaymentMethod = require('../../models/admin/PaymentMethod');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const methods = await PaymentMethod.find().sort({ order: 1, label: 1 }).lean();
  return res.status(200).json(ApiResponse.ok(methods, 'Payment methods'));
});

const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const method = mongoose.isValidObjectId(id)
    ? await PaymentMethod.findById(id)
    : await PaymentMethod.findOne({ code: id });
  if (!method) throw ApiError.notFound('Payment method not found');

  const patch = req.body || {};
  const hasEnabled = Object.prototype.hasOwnProperty.call(patch, 'enabled');
  const hasConfig = Object.prototype.hasOwnProperty.call(patch, 'config');
  const hasOrder = Object.prototype.hasOwnProperty.call(patch, 'order') || Object.prototype.hasOwnProperty.call(patch, 'sortOrder');
  if (!hasEnabled && !hasConfig && !hasOrder) {
    throw ApiError.badRequest('Provide enabled, config, or order to update');
  }
  if (hasEnabled && typeof patch.enabled !== 'boolean') {
    throw ApiError.badRequest('enabled must be a boolean');
  }
  if (hasConfig && (!patch.config || typeof patch.config !== 'object' || Array.isArray(patch.config))) {
    throw ApiError.badRequest('config must be an object');
  }

  if (hasEnabled) method.enabled = patch.enabled;
  if (hasOrder) {
    const order = hasOrder && patch.order !== undefined ? patch.order : patch.sortOrder;
    if (typeof Number(order) !== 'number' || Number.isNaN(Number(order))) {
      throw ApiError.badRequest('order must be a number');
    }
    method.order = Number(order);
  }
  if (hasConfig) {
    const invalidKey = Object.keys(patch.config).find((key) =>
      key.startsWith('$') || key.includes('.') || ['__proto__', 'constructor', 'prototype'].includes(key)
    );
    if (invalidKey) throw ApiError.badRequest(`Invalid config key: ${invalidKey}`);
    method.config = { ...patch.config };
    method.markModified('config');
  }

  await method.save();
  return res.status(200).json(ApiResponse.ok(method, 'Payment method updated'));
});

module.exports = { list, update };
