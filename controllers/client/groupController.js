const StudyGroup = require('../../models/client/StudyGroup');
const Course = require('../../models/client/Course');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { getPagination, paginate } = require('../../utils/paginate');

const list = asyncHandler(async (req, res) => {
  const { page, limit } = getPagination(req.query);
  const filter = { active: true };
  if (req.query.course) filter.course = req.query.course;
  if (req.query.mine === 'true') filter.members = req.user.id;

  const { items, meta } = await paginate(StudyGroup, filter, {
    page, limit, populate: { path: 'course', select: 'name code' },
  });
  return res.status(200).json(ApiResponse.ok(items, 'Groups', meta));
});

const detail = asyncHandler(async (req, res) => {
  const group = await StudyGroup.findById(req.params.id)
    .populate('course', 'name code')
    .populate('owner', 'name email avatarUrl')
    .populate('members', 'name email avatarUrl')
    .lean();
  if (!group) throw ApiError.notFound('Group not found');
  return res.status(200).json(ApiResponse.ok(group, 'Group'));
});

const create = asyncHandler(async (req, res) => {
  const { name, description, course, isPrivate } = req.body;
  if (!name) throw ApiError.badRequest('name required');
  if (course && !(await Course.exists({ _id: course }))) throw ApiError.badRequest('Invalid course');

  const group = await StudyGroup.create({
    name,
    description: description || '',
    course: course || null,
    owner: req.user.id,
    members: [req.user.id],
    isPrivate: !!isPrivate,
  });
  return res.status(201).json(ApiResponse.created(group, 'Group created'));
});

const update = asyncHandler(async (req, res) => {
  const group = await StudyGroup.findById(req.params.id);
  if (!group) throw ApiError.notFound('Group not found');
  if (String(group.owner) !== String(req.user.id)) throw ApiError.forbidden('Only owner can update');
  const allowed = ['name', 'description', 'course', 'isPrivate'];
  for (const k of allowed) if (k in req.body) group[k] = req.body[k];
  await group.save();
  return res.status(200).json(ApiResponse.ok(group, 'Group updated'));
});

const join = asyncHandler(async (req, res) => {
  const group = await StudyGroup.findById(req.params.id);
  if (!group) throw ApiError.notFound('Group not found');
  if (group.isPrivate) throw ApiError.forbidden('Private group');
  if (!group.members.map(String).includes(String(req.user.id))) {
    group.members.push(req.user.id);
    await group.save();
  }
  return res.status(200).json(ApiResponse.ok(group, 'Joined'));
});

const leave = asyncHandler(async (req, res) => {
  const group = await StudyGroup.findById(req.params.id);
  if (!group) throw ApiError.notFound('Group not found');
  if (String(group.owner) === String(req.user.id)) throw ApiError.badRequest('Owner cannot leave');
  group.members = group.members.filter((m) => String(m) !== String(req.user.id));
  await group.save();
  return res.status(200).json(ApiResponse.ok(null, 'Left group'));
});

const remove = asyncHandler(async (req, res) => {
  const group = await StudyGroup.findById(req.params.id);
  if (!group) throw ApiError.notFound('Group not found');
  if (String(group.owner) !== String(req.user.id)) throw ApiError.forbidden('Only owner can delete');
  group.active = false;
  await group.save();
  return res.status(200).json(ApiResponse.ok(null, 'Group deleted'));
});

module.exports = { list, detail, create, update, join, leave, remove };