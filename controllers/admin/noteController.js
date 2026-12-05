const Note = require('../../models/client/Note');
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

  const { items, meta } = await paginate(Note, filter, {
    page, limit, populate: { path: 'course', select: 'name code' },
  });
  return res.status(200).json(ApiResponse.ok(items, 'Notes', meta));
});

const detail = asyncHandler(async (req, res) => {
  const note = await Note.findById(req.params.id).populate('course', 'name code').lean();
  if (!note) throw ApiError.notFound('Note not found');
  return res.status(200).json(ApiResponse.ok(note, 'Note'));
});

const create = asyncHandler(async (req, res) => {
  const { title, course, topic, content, tags } = req.body;
  if (!title || !course) throw ApiError.badRequest('title and course required');
  if (!req.file) throw ApiError.badRequest('file required');

  const courseDoc = await Course.findById(course);
  if (!courseDoc) throw ApiError.badRequest('Invalid course');

  const slugBase = slugify(title);
  let slug = slugBase;
  let n = 1;
  while (await Note.exists({ slug })) slug = `${slugBase}-${n++}`;

  const upload = await uploadService.uploadNote(req.file.buffer, { filename: slug });

  const note = await Note.create({
    title,
    slug,
    course,
    topic: topic || '',
    content: content || '',
    fileUrl: upload.url,
    filePublicId: upload.publicId,
    fileSizeBytes: upload.size,
    tags: Array.isArray(tags) ? tags : [],
    uploadedBy: req.admin.id,
  });
  return res.status(201).json(ApiResponse.created(note, 'Note created'));
});

const update = asyncHandler(async (req, res) => {
  const allowed = ['title', 'course', 'topic', 'content', 'tags', 'published'];
  const patch = {};
  for (const k of allowed) if (k in req.body) patch[k] = req.body[k];
  if (req.file) {
    const upload = await uploadService.uploadNote(req.file.buffer, { filename: `note-${req.params.id}-${Date.now()}` });
    patch.fileUrl = upload.url;
    patch.filePublicId = upload.publicId;
    patch.fileSizeBytes = upload.size;
  }
  const note = await Note.findByIdAndUpdate(req.params.id, patch, { new: true });
  if (!note) throw ApiError.notFound('Note not found');
  return res.status(200).json(ApiResponse.ok(note, 'Note updated'));
});

const remove = asyncHandler(async (req, res) => {
  const note = await Note.findById(req.params.id);
  if (!note) throw ApiError.notFound('Note not found');
  if (note.filePublicId) {
    try { await uploadService.destroy(note.filePublicId, 'raw'); } catch {}
  }
  await note.deleteOne();
  return res.status(200).json(ApiResponse.ok(null, 'Note deleted'));
});

module.exports = { list, detail, create, update, remove };