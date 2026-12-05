const Course = require('../../models/client/Course');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const courses = await Course.find({ active: true }).sort({ name: 1 }).lean();
  return res.status(200).json(ApiResponse.ok(courses, 'Courses'));
});

const detail = asyncHandler(async (req, res) => {
  const course = await Course.findOne({ slug: req.params.slug, active: true }).lean();
  if (!course) return res.status(404).json({ success: false, error: 'Course not found', code: 'NOT_FOUND' });
  return res.status(200).json(ApiResponse.ok(course, 'Course'));
});

module.exports = { list, detail };