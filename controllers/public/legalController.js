const Legal = require('../../models/admin/Legal');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const docs = await Legal.find({ published: true }).select('slug title version effectiveAt').sort({ title: 1 }).lean();
  return res.status(200).json(ApiResponse.ok(docs, 'Legal docs'));
});

const detail = asyncHandler(async (req, res) => {
  const doc = await Legal.findOne({ slug: req.params.slug, published: true }).lean();
  if (!doc) return res.status(404).json({ success: false, error: 'Not found', code: 'NOT_FOUND' });
  return res.status(200).json(ApiResponse.ok(doc, 'Legal doc'));
});

module.exports = { list, detail };