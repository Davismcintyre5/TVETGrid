const meetingControlService = require('../../services/meetingControlService');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { getPagination } = require('../../utils/paginate');

const masterMute = asyncHandler(async (req, res) => {
  const meeting = await meetingControlService.setMasterMute({
    meetingId: req.params.id,
    hostId: req.user.id,
    muted: Boolean(req.body?.muted),
  });
  return res.status(200).json(ApiResponse.ok(meeting, `Master mute ${meeting.masterMuted ? 'on' : 'off'}`));
});

const coHosts = asyncHandler(async (req, res) => {
  const { userId, action } = req.body || {};
  if (!userId || !['add', 'remove'].includes(action)) {
    throw ApiError.badRequest('userId and action (add|remove) required');
  }
  const meeting = await meetingControlService.updateCoHosts({
    meetingId: req.params.id,
    hostId: req.user.id,
    userId,
    action,
  });
  return res.status(200).json(ApiResponse.ok(meeting, 'Co-hosts updated'));
});

const kick = asyncHandler(async (req, res) => {
  const { identity } = req.body || {};
  if (!identity) throw ApiError.badRequest('identity required');
  const result = await meetingControlService.kickParticipant({
    meetingId: req.params.id,
    actorId: req.user.id,
    identity,
  });
  return res.status(200).json(ApiResponse.ok(result, 'Participant removed'));
});

const invite = asyncHandler(async (req, res) => {
  const { emails } = req.body || {};
  if (!Array.isArray(emails) || emails.length === 0) throw ApiError.badRequest('emails required');
  const result = await meetingControlService.inviteByEmail({
    meetingId: req.params.id,
    userId: req.user.id,
    emails,
  });
  return res.status(200).json(ApiResponse.ok(result, 'Invites queued'));
});

const listMessages = asyncHandler(async (req, res) => {
  const { page, limit } = getPagination(req.query);
  const { items, meta } = await meetingControlService.listMessages({
    meetingId: req.params.id,
    userId: req.user.id,
    page,
    limit,
  });
  return res.status(200).json(ApiResponse.ok(items, 'Messages', meta));
});

const sendMessage = asyncHandler(async (req, res) => {
  const message = await meetingControlService.sendMessage({
    meetingId: req.params.id,
    userId: req.user.id,
    body: req.body?.body,
  });
  return res.status(201).json(ApiResponse.created(message, 'Message sent'));
});

const react = asyncHandler(async (req, res) => {
  const { emoji } = req.body || {};
  if (!emoji) throw ApiError.badRequest('emoji required');
  meetingControlService.broadcastReaction({
    meetingId: req.params.id,
    user: req.user,
    emoji,
  });
  return res.status(200).json(ApiResponse.ok(null, 'Reacted'));
});

module.exports = { masterMute, coHosts, kick, invite, listMessages, sendMessage, react };