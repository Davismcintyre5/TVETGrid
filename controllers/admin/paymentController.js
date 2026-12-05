const Payment = require('../../models/admin/Payment');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { getPagination, paginate } = require('../../utils/paginate');

const list = asyncHandler(async (req, res) => {
  const { page, limit } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.method) filter.method = req.query.method;
  if (req.query.user) filter.user = req.query.user;
  if (req.query.q) filter.reference = { $regex: String(req.query.q), $options: 'i' };

  const { items, meta } = await paginate(Payment, filter, {
    page, limit, sort: { createdAt: -1 },
    populate: { path: 'user', select: 'name email phone' },
  });
  return res.status(200).json(ApiResponse.ok(items, 'Payments', meta));
});

const detail = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id)
    .populate('user', 'name email phone')
    .populate('invoice', 'invoiceNumber total status')
    .lean();
  if (!payment) throw ApiError.notFound('Payment not found');
  return res.status(200).json(ApiResponse.ok(payment, 'Payment'));
});

const stats = asyncHandler(async (req, res) => {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [agg] = await Payment.aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        total: { $sum: '$amount' },
      },
    },
  ]);
  const all = await Payment.aggregate([
    { $match: { createdAt: { $gte: since } } },
    { $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$amount' } } },
  ]);
  return res.status(200).json(ApiResponse.ok({
    last30d: all.reduce((acc, r) => ({ ...acc, [r._id]: { count: r.count, total: r.total } }), {}),
  }, 'Payment stats'));
});

const markPaid = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw ApiError.notFound('Payment not found');
  if (payment.status === 'success') throw ApiError.badRequest('Already marked paid');
  payment.status = 'success';
  payment.paidAt = new Date();
  if (req.body.receipt) payment.receipt = req.body.receipt;
  await payment.save();
  return res.status(200).json(ApiResponse.ok(payment, 'Payment marked paid'));
});

module.exports = { list, detail, stats, markPaid };