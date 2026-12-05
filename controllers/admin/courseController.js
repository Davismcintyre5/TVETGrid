const Course = require('../../models/client/Course');
const slugify = require('../../utils/slugify');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { getPagination, paginate } = require('../../utils/paginate');

const list = asyncHandler(async (req, res) => {
  const { page, limit } = getPagination(req.query);
  const filter = {};
  if (req.query.q) filter.name = { $regex: String(req.query.q), $options: 'i' };
  if (req.query.active != null) filter.active = req.query.active === 'true';

  const { items, meta } = await paginate(Course, filter, { page, limit });
  return res.status(200).json(ApiResponse.ok(items, 'Courses', meta));
});

const detail = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id).lean();
  if (!course) throw ApiError.notFound('Course not found');
  return res.status(200).json(ApiResponse.ok(course, 'Course'));
});

const create = asyncHandler(async (req, res) => {
  const { name, code, description, level } = req.body;
  if (!name) throw ApiError.badRequest('name required');
  const slugBase = slugify(name);
  let slug = slugBase;
  let n = 1;
  while (await Course.exists({ slug })) slug = `${slugBase}-${n++}`;

  const course = await Course.create({ name, slug, code, description, level });
  return res.status(201).json(ApiResponse.created(course, 'Course created'));
});

const update = asyncHandler(async (req, res) => {
  const allowed = ['name', 'code', 'description', 'level', 'active'];
  const patch = {};
  for (const k of allowed) if (k in req.body) patch[k] = req.body[k];
  const course = await Course.findByIdAndUpdate(req.params.id, patch, { new: true });
  if (!course) throw ApiError.notFound('Course not found');
  return res.status(200).json(ApiResponse.ok(course, 'Course updated'));
});

const remove = asyncHandler(async (req, res) => {
  const course = await Course.findByIdAndDelete(req.params.id);
  if (!course) throw ApiError.notFound('Course not found');
  return res.status(200).json(ApiResponse.ok(null, 'Course deleted'));
});

module.exports = { list, detail, create, update, remove };