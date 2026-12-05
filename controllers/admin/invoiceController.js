const Invoice = require('../../models/admin/Invoice');
const invoiceService = require('../../services/invoiceService');
const User = require('../../models/client/User');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { getPagination, paginate } = require('../../utils/paginate');

const list = asyncHandler(async (req, res) => {
  const { page, limit } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.type) filter.type = req.query.type;
  if (req.query.user) filter.user = req.query.user;

  const { items, meta } = await paginate(Invoice, filter, {
    page, limit, sort: { createdAt: -1 },
    populate: { path: 'user', select: 'name email phone' },
  });
  return res.status(200).json(ApiResponse.ok(items, 'Invoices', meta));
});

const detail = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id).populate('user', 'name email phone').lean();
  if (!invoice) throw ApiError.notFound('Invoice not found');
  return res.status(200).json(ApiResponse.ok(invoice, 'Invoice'));
});

const create = asyncHandler(async (req, res) => {
  const { userId, plan, planPrice, planInterval, type } = req.body;
  if (!userId) throw ApiError.badRequest('userId required');
  const user = await User.findById(userId).lean();
  if (!user) throw ApiError.notFound('User not found');

  const { invoice } = await invoiceService.generateInvoice({
    userId, user, plan, planPrice, planInterval, type: type || 'registration',
  });

  return res.status(201).json(ApiResponse.created(invoice, 'Invoice created'));
});

const cancel = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) throw ApiError.notFound('Invoice not found');
  if (invoice.status === 'paid') throw ApiError.badRequest('Cannot cancel a paid invoice');
  invoice.status = 'cancelled';
  await invoice.save();
  return res.status(200).json(ApiResponse.ok(invoice, 'Invoice cancelled'));
});

module.exports = { list, detail, create, cancel };