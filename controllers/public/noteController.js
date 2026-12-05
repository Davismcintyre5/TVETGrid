const Note = require('../../models/client/Note');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { getPagination, paginate } = require('../../utils/paginate');

const list = asyncHandler(async (req, res) => {
  const { page, limit } = getPagination(req.query);
  const filter = { published: true };
  if (req.query.q) filter.title = { $regex: String(req.query.q), $options: 'i' };
  if (req.query.course) filter.course = req.query.course;
  if (req.query.topic) filter.topic = req.query.topic;

  const { items, meta } = await paginate(Note, filter, {
    page, limit,
    select: 'title slug course topic fileSizeBytes downloads views tags createdAt',
    populate: { path: 'course', select: 'name code' },
  });
  return res.status(200).json(ApiResponse.ok(items, 'Notes', meta));
});

const detail = asyncHandler(async (req, res) => {
  const note = await Note.findOne({ slug: req.params.slug, published: true })
    .populate('course', 'name code')
    .lean();
  if (!note) throw ApiError.notFound('Note not found');
  await Note.updateOne({ _id: note._id }, { $inc: { views: 1 } });
  return res.status(200).json(ApiResponse.ok(note, 'Note'));
});

const download = asyncHandler(async (req, res) => {
  const note = await Note.findOne({ slug: req.params.slug, published: true }).lean();
  if (!note) throw ApiError.notFound('Note not found');
  await Note.updateOne({ _id: note._id }, { $inc: { downloads: 1 } });
  return res.status(200).json(ApiResponse.ok({ url: note.fileUrl, filename: `${note.slug}.pdf` }, 'Download'));
});

module.exports = { list, detail, download };