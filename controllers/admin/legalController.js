const Legal = require('../../models/admin/Legal');
const slugify = require('../../utils/slugify');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { getPagination, paginate } = require('../../utils/paginate');

const list = asyncHandler(async (req, res) => {
  const { page, limit } = getPagination(req.query);
  const { items, meta } = await paginate(Legal, {}, { page, limit, sort: { createdAt: -1 } });
  return res.status(200).json(ApiResponse.ok(items, 'Legal docs', meta));
});

const detail = asyncHandler(async (req, res) => {
  const doc = await Legal.findById(req.params.id).lean();
  if (!doc) throw ApiError.notFound('Legal doc not found');
  return res.status(200).json(ApiResponse.ok(doc, 'Legal doc'));
});

const create = asyncHandler(async (req, res) => {
  const { title, body, version, effectiveAt, published } = req.body;
  if (!title || !body) throw ApiError.badRequest('title and body required');
  const slug = slugify(title);
  if (await Legal.exists({ slug })) throw ApiError.conflict('Slug already exists');
  const doc = await Legal.create({ slug, title, body, version, effectiveAt, published });
  return res.status(201).json(ApiResponse.created(doc, 'Legal doc created'));
});

const update = asyncHandler(async (req, res) => {
  const allowed = ['title', 'body', 'version', 'effectiveAt', 'published'];
  const patch = {};
  for (const k of allowed) if (k in req.body) patch[k] = req.body[k];
  const doc = await Legal.findByIdAndUpdate(req.params.id, patch, { new: true });
  if (!doc) throw ApiError.notFound('Legal doc not found');
  return res.status(200).json(ApiResponse.ok(doc, 'Legal doc updated'));
});

const remove = asyncHandler(async (req, res) => {
  const doc = await Legal.findByIdAndDelete(req.params.id);
  if (!doc) throw ApiError.notFound('Legal doc not found');
  return res.status(200).json(ApiResponse.ok(null, 'Legal doc deleted'));
});

module.exports = { list, detail, create, update, remove };