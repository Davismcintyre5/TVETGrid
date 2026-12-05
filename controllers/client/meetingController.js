const Meeting = require('../../models/client/Meeting');
const MeetingSession = require('../../models/client/MeetingSession');
const liveService = require('../../services/liveService');
const meetingControlService = require('../../services/meetingControlService');
const { dispatchEmail } = require('../../utils/dispatch');
const { getIO } = require('../../config/socket');
const { incrUsage } = require('../../middleware/client/checkLimit');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { getPagination, paginate } = require('../../utils/paginate');

function roomId() {
  return `room_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

const list = asyncHandler(async (req, res) => {
  const { page, limit } = getPagination(req.query);
  const filter = { host: req.user.id };
  if (req.query.status) filter.status = req.query.status;
  const { items, meta } = await paginate(Meeting, filter, { page, limit });
  return res.status(200).json(ApiResponse.ok(items, 'Meetings', meta));
});

const detail = asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.id)
    .populate('host', 'name email avatarUrl')
    .populate('coHosts', 'name email avatarUrl')
    .populate('group', 'name')
    .lean();
  if (!meeting) throw ApiError.notFound('Meeting not found');
  return res.status(200).json(ApiResponse.ok(meeting, 'Meeting'));
});

const byRoom = asyncHandler(async (req, res) => {
  const meeting = await Meeting.findOne({ room: req.params.room })
    .select('_id title status host coHosts room recordingAllowed masterMuted')
    .lean();
  if (!meeting) throw ApiError.notFound('Meeting not found');
  return res.status(200).json(ApiResponse.ok(meeting, 'Meeting'));
});

const create = asyncHandler(async (req, res) => {
  const { title, description, scheduledAt, group, isGuestAllowed, inviteEmails } = req.body;
  if (!title) throw ApiError.badRequest('title required');

  const meeting = await Meeting.create({
    title,
    description: description || '',
    host: req.user.id,
    group: group || null,
    room: roomId(),
    scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
    status: scheduledAt ? 'scheduled' : 'live',
    startedAt: scheduledAt ? null : new Date(),
    isGuestAllowed: isGuestAllowed !== false,
  });

  await incrUsage(req.user.id, 'hosts', 1);

  if (Array.isArray(inviteEmails)) {
    for (const email of inviteEmails) {
      dispatchEmail('meetingInvite', email, {
        name: 'there',
        host: req.user.name || req.user.email,
        title: meeting.title,
        when: scheduledAt || 'Now',
        joinUrl: `${process.env.APP_URL || ''}/meet/${meeting.room}`,
      });
    }
  }

  return res.status(201).json(ApiResponse.created(meeting, 'Meeting created'));
});

const start = asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.id);
  if (!meeting) throw ApiError.notFound('Meeting not found');
  if (String(meeting.host) !== String(req.user.id)) throw ApiError.forbidden('Only host');
  if (meeting.status === 'live') throw ApiError.badRequest('Already live');

  meeting.status = 'live';
  meeting.startedAt = new Date();
  await meeting.save();

  return res.status(200).json(ApiResponse.ok(meeting, 'Meeting started'));
});

const end = asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.id);
  if (!meeting) throw ApiError.notFound('Meeting not found');
  if (String(meeting.host) !== String(req.user.id)) throw ApiError.forbidden('Only host');

  meeting.status = 'ended';
  meeting.endedAt = new Date();
  if (meeting.startedAt) {
    meeting.durationMinutes = Math.round((meeting.endedAt - meeting.startedAt) / 60000);
  }
  await meeting.save();

  try {
    await liveService.closeOpenSessions(meeting._id);
  } catch {}
  try {
    await meetingControlService.expirePendingRequests(meeting._id);
  } catch {}

  return res.status(200).json(ApiResponse.ok(meeting, 'Meeting ended'));
});

const join = asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.id);
  if (!meeting) throw ApiError.notFound('Meeting not found');
  if (meeting.status === 'ended' || meeting.status === 'cancelled') throw ApiError.badRequest('Meeting not joinable');

  const identity = `user_${req.user.id}`;
  const token = await liveService.mintToken({
    identity,
    name: req.user.name || req.user.email,
    room: meeting.room,
    metadata: JSON.stringify({ role: 'student', meetingId: meeting._id.toString() }),
  });

  return res.status(200).json(ApiResponse.ok({
    token,
    url: process.env.LIVEKIT_URL || '',
    room: meeting.room,
    identity,
    meetingId: meeting._id.toString(),
    masterMuted: meeting.masterMuted,
    isHost: String(meeting.host) === String(req.user.id),
    isCoHost: (meeting.coHosts || []).some((id) => String(id) === String(req.user.id)),
  }, 'Joined'));
});

const requestSummary = asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.id);
  if (!meeting) throw ApiError.notFound('Meeting not found');
  if (String(meeting.host) !== String(req.user.id)) throw ApiError.forbidden('Only host');
  if (!meeting.recordingAllowed) throw ApiError.badRequest('Meeting was not recorded');
  if (meeting.summaryStatus === 'processing' || meeting.summaryStatus === 'ready') {
    throw ApiError.badRequest(`Summary already ${meeting.summaryStatus}`);
  }

  meeting.summaryRequested = true;
  meeting.summaryStatus = 'processing';
  await meeting.save();

  return res.status(200).json(ApiResponse.ok(meeting, 'Summary requested'));
});

const summary = asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.id).lean();
  if (!meeting) throw ApiError.notFound('Meeting not found');
  return res.status(200).json(ApiResponse.ok({
    status: meeting.summaryStatus,
    url: meeting.summaryUrl,
    format: meeting.summaryFormat,
    recorded: meeting.recordingAllowed,
  }, 'Summary'));
});

const remove = asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.id);
  if (!meeting) throw ApiError.notFound('Meeting not found');
  if (String(meeting.host) !== String(req.user.id)) throw ApiError.forbidden('Only host');
  meeting.status = 'cancelled';
  await meeting.save();
  return res.status(200).json(ApiResponse.ok(null, 'Meeting cancelled'));
});

module.exports = { list, detail, byRoom, create, start, end, join, requestSummary, summary, remove };