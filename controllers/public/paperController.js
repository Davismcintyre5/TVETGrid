const Paper = require('../../models/client/Paper');
const Course = require('../../models/client/Course');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { getPagination, paginate } = require('../../utils/paginate');

const list = asyncHandler(async (req, res) => {
  const { page, limit } = getPagination(req.query);
  const filter = { published: true };
  if (req.query.q) filter.title = { $regex: String(req.query.q), $options: 'i' };
  if (req.query.course) filter.course = req.query.course;
  if (req.query.year) filter.year = Number(req.query.year);

  const { items, meta } = await paginate(Paper, filter, {
    page, limit,
    select: 'title slug course year term fileSizeBytes downloads views tags createdAt',
    populate: { path: 'course', select: 'name code' },
  });
  return res.status(200).json(ApiResponse.ok(items, 'Papers', meta));
});

const detail = asyncHandler(async (req, res) => {
  const paper = await Paper.findOne({ slug: req.params.slug, published: true })
    .populate('course', 'name code')
    .lean();
  if (!paper) throw ApiError.notFound('Paper not found');
  await Paper.updateOne({ _id: paper._id }, { $inc: { views: 1 } });
  return res.status(200).json(ApiResponse.ok(paper, 'Paper'));
});

const download = asyncHandler(async (req, res) => {
  const paper = await Paper.findOne({ slug: req.params.slug, published: true }).lean();
  if (!paper) throw ApiError.notFound('Paper not found');
  await Paper.updateOne({ _id: paper._id }, { $inc: { downloads: 1 } });
  return res.status(200).json(ApiResponse.ok({ url: paper.fileUrl, filename: `${paper.slug}.pdf` }, 'Download'));
});

module.exports = { list, detail, download };