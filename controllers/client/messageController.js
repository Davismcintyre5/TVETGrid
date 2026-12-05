const Message = require('../../models/client/Message');
const StudyGroup = require('../../models/client/StudyGroup');
const { getIO } = require('../../config/socket');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { getPagination, paginate } = require('../../utils/paginate');

const list = asyncHandler(async (req, res) => {
  const { page, limit } = getPagination(req.query);
  const group = await StudyGroup.findById(req.params.groupId).lean();
  if (!group) throw ApiError.notFound('Group not found');
  if (!group.members.map(String).includes(String(req.user.id))) throw ApiError.forbidden('Not a member');

  const { items, meta } = await paginate(Message, { group: group._id, deletedAt: null }, {
    page, limit, sort: { createdAt: -1 },
    populate: { path: 'sender', select: 'name email avatarUrl' },
  });
  return res.status(200).json(ApiResponse.ok(items.reverse(), 'Messages', meta));
});

const send = asyncHandler(async (req, res) => {
  const { body, attachments } = req.body;
  if (!body) throw ApiError.badRequest('body required');
  const group = await StudyGroup.findById(req.params.groupId).lean();
  if (!group) throw ApiError.notFound('Group not found');
  if (!group.members.map(String).includes(String(req.user.id))) throw ApiError.forbidden('Not a member');

  const message = await Message.create({
    group: group._id,
    sender: req.user.id,
    body,
    attachments: Array.isArray(attachments) ? attachments : [],
  });
  const populated = await Message.findById(message._id).populate('sender', 'name email avatarUrl').lean();

  const io = getIO();
  if (io) io.of('/chat').to(`group:${group._id}`).emit('message:new', populated);

  return res.status(201).json(ApiResponse.created(populated, 'Message sent'));
});

const remove = asyncHandler(async (req, res) => {
  const message = await Message.findById(req.params.id);
  if (!message) throw ApiError.notFound('Message not found');
  if (String(message.sender) !== String(req.user.id)) throw ApiError.forbidden('Only sender can delete');
  message.deletedAt = new Date();
  await message.save();
  return res.status(200).json(ApiResponse.ok(null, 'Message deleted'));
});

module.exports = { list, send, remove };