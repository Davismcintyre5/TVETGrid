const Paper = require('../../models/client/Paper');
const Course = require('../../models/client/Course');
const uploadService = require('../../services/uploadService');
const slugify = require('../../utils/slugify');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { getPagination, paginate } = require('../../utils/paginate');

const list = asyncHandler(async (req, res) => {
  const { page, limit } = getPagination(req.query);
  const filter = {};
  if (req.query.q) filter.title = { $regex: String(req.query.q), $options: 'i' };
  if (req.query.course) filter.course = req.query.course;
  if (req.query.published != null) filter.published = req.query.published === 'true';

  const { items, meta } = await paginate(Paper, filter, {
    page, limit, populate: { path: 'course', select: 'name code' },
  });
  return res.status(200).json(ApiResponse.ok(items, 'Papers', meta));
});

const detail = asyncHandler(async (req, res) => {
  const paper = await Paper.findById(req.params.id).populate('course', 'name code').lean();
  if (!paper) throw ApiError.notFound('Paper not found');
  return res.status(200).json(ApiResponse.ok(paper, 'Paper'));
});

const create = asyncHandler(async (req, res) => {
  const { title, course, year, term, tags } = req.body;
  if (!title || !course) throw ApiError.badRequest('title and course required');
  if (!req.file) throw ApiError.badRequest('file required');

  const courseDoc = await Course.findById(course);
  if (!courseDoc) throw ApiError.badRequest('Invalid course');

  const slugBase = slugify(`${title}-${year || ''}`);
  let slug = slugBase;
  let n = 1;
  while (await Paper.exists({ slug })) slug = `${slugBase}-${n++}`;

  const upload = await uploadService.uploadPaper(req.file.buffer, { filename: slug });

  const paper = await Paper.create({
    title,
    slug,
    course,
    year: year || null,
    term: term || '',
    fileUrl: upload.url,
    filePublicId: upload.publicId,
    fileSizeBytes: upload.size,
    tags: Array.isArray(tags) ? tags : [],
    uploadedBy: req.admin.id,
  });
  return res.status(201).json(ApiResponse.created(paper, 'Paper created'));
});

const update = asyncHandler(async (req, res) => {
  const allowed = ['title', 'course', 'year', 'term', 'tags', 'published'];
  const patch = {};
  for (const k of allowed) if (k in req.body) patch[k] = req.body[k];
  if (req.file) {
    const upload = await uploadService.uploadPaper(req.file.buffer, { filename: `paper-${req.params.id}-${Date.now()}` });
    patch.fileUrl = upload.url;
    patch.filePublicId = upload.publicId;
    patch.fileSizeBytes = upload.size;
  }
  const paper = await Paper.findByIdAndUpdate(req.params.id, patch, { new: true });
  if (!paper) throw ApiError.notFound('Paper not found');
  return res.status(200).json(ApiResponse.ok(paper, 'Paper updated'));
});

const remove = asyncHandler(async (req, res) => {
  const paper = await Paper.findById(req.params.id);
  if (!paper) throw ApiError.notFound('Paper not found');
  if (paper.filePublicId) {
    try { await uploadService.destroy(paper.filePublicId, 'raw'); } catch {}
  }
  await paper.deleteOne();
  return res.status(200).json(ApiResponse.ok(null, 'Paper deleted'));
});

module.exports = { list, detail, create, update, remove };