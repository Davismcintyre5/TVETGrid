const Report = require('../../models/admin/Report');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { getPagination, paginate } = require('../../utils/paginate');

const list = asyncHandler(async (req, res) => {
  const { page, limit } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.targetType) filter.targetType = req.query.targetType;

  const { items, meta } = await paginate(Report, filter, {
    page, limit, sort: { createdAt: -1 },
    populate: { path: 'reporter', select: 'name email' },
  });
  return res.status(200).json(ApiResponse.ok(items, 'Reports', meta));
});

const detail = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id)
    .populate('reporter', 'name email')
    .populate('reviewedBy', 'name email')
    .lean();
  if (!report) throw ApiError.notFound('Report not found');
  return res.status(200).json(ApiResponse.ok(report, 'Report'));
});

const resolve = asyncHandler(async (req, res) => {
  const { status, resolutionNote } = req.body;
  if (!['resolved', 'dismissed', 'reviewing'].includes(status)) {
    throw ApiError.badRequest('Invalid status');
  }
  const report = await Report.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        status,
        resolutionNote: resolutionNote || '',
        reviewedBy: req.admin.id,
        resolvedAt: status === 'resolved' || status === 'dismissed' ? new Date() : null,
      },
    },
    { new: true }
  );
  if (!report) throw ApiError.notFound('Report not found');
  return res.status(200).json(ApiResponse.ok(report, 'Report updated'));
});

module.exports = { list, detail, resolve };