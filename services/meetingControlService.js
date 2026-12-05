const mongoose = require('mongoose');
const Meeting = require('../models/client/Meeting');
const MeetingSession = require('../models/client/MeetingSession');
const MeetingRecordingRequest = require('../models/client/MeetingRecordingRequest');
const MeetingMessage = require('../models/client/MeetingMessage');
const User = require('../models/client/User');
const liveService = require('./liveService');
const { dispatchEmail } = require('../utils/dispatch');
const { getIO } = require('../config/socket');
const logger = require('../utils/logger');

function emitToMeeting(meetingId, event, payload) {
  const io = getIO();
  if (io) io.of('/meetings').to(`meeting:${meetingId}`).emit(event, payload);
}

function emitToUser(userId, event, payload) {
  const io = getIO();
  if (io) io.of('/meetings').to(`user:${userId}`).emit(event, payload);
}

async function listRecordingRequests(meetingId) {
  return MeetingRecordingRequest.find({ meeting: meetingId })
    .sort({ createdAt: -1 })
    .populate('requestedBy', 'name email avatarUrl')
    .populate('respondedBy', 'name email')
    .lean();
}

async function createRecordingRequest({ meetingId, userId, note = '' }) {
  const meeting = await Meeting.findById(meetingId);
  if (!meeting) throw new Error('Meeting not found');
  if (meeting.status !== 'live') throw new Error('Meeting is not live');

  const existing = await MeetingRecordingRequest.findOne({
    meeting: meeting._id,
    requestedBy: userId,
    status: 'pending',
  });
  if (existing) return existing;

  const request = await MeetingRecordingRequest.create({
    meeting: meeting._id,
    requestedBy: userId,
    note,
  });

  const requester = await User.findById(userId).select('name email avatarUrl').lean();
  const pendingCount = await MeetingRecordingRequest.countDocuments({
    meeting: meeting._id,
    status: 'pending',
  });

  emitToUser(meeting.host.toString(), 'meeting:recording:requested', {
    meetingId: meeting._id.toString(),
    requestId: request._id.toString(),
    requestedBy: requester
      ? { _id: requester._id.toString(), name: requester.name, avatarUrl: requester.avatarUrl }
      : null,
    pendingCount,
  });

  return request;
}

async function approveRecordingRequest({ meetingId, requestId, hostId }) {
  const meeting = await Meeting.findById(meetingId);
  if (!meeting) throw new Error('Meeting not found');
  if (meeting.host.toString() !== hostId.toString()) throw new Error('Only host can approve');

  const request = await MeetingRecordingRequest.findById(requestId);
  if (!request || request.meeting.toString() !== meeting._id.toString()) {
    throw new Error('Request not found');
  }
  if (request.status !== 'pending') throw new Error(`Request already ${request.status}`);

  if (!meeting.recordingAllowed) {
    meeting.recordingAllowed = true;
    meeting.summaryRequested = true;
    meeting.summaryStatus = 'processing';
    await meeting.save();
    if (meeting.status === 'live') {
      await liveService.startAudioEgress(meeting.room, meeting._id.toString());
    }
  }

  await MeetingRecordingRequest.updateMany(
    { meeting: meeting._id, status: 'pending' },
    { $set: { status: 'approved', respondedBy: hostId, respondedAt: new Date() } }
  );

  emitToMeeting(meeting._id.toString(), 'meeting:recording:approved', {
    meetingId: meeting._id.toString(),
    approvedBy: hostId.toString(),
  });
  emitToUser(request.requestedBy.toString(), 'meeting:recording:approved', {
    meetingId: meeting._id.toString(),
    requestId: request._id.toString(),
  });

  return Meeting.findById(meeting._id).lean();
}

async function denyRecordingRequest({ meetingId, requestId, hostId }) {
  const meeting = await Meeting.findById(meetingId);
  if (!meeting) throw new Error('Meeting not found');
  if (meeting.host.toString() !== hostId.toString()) throw new Error('Only host can deny');

  const request = await MeetingRecordingRequest.findById(requestId);
  if (!request || request.meeting.toString() !== meeting._id.toString()) {
    throw new Error('Request not found');
  }
  if (request.status !== 'pending') throw new Error(`Request already ${request.status}`);

  request.status = 'denied';
  request.respondedBy = hostId;
  request.respondedAt = new Date();
  await request.save();

  emitToUser(request.requestedBy.toString(), 'meeting:recording:denied', {
    meetingId: meeting._id.toString(),
    requestId: request._id.toString(),
  });

  return request.toObject();
}

async function expirePendingRequests(meetingId) {
  await MeetingRecordingRequest.updateMany(
    { meeting: meetingId, status: 'pending' },
    { $set: { status: 'expired' } }
  );
}

async function toggleRecording({ meetingId, hostId, enabled }) {
  const meeting = await Meeting.findById(meetingId);
  if (!meeting) throw new Error('Meeting not found');
  if (meeting.host.toString() !== hostId.toString()) throw new Error('Only host can toggle recording');
  if (meeting.status !== 'live') throw new Error('Meeting is not live');

  if (enabled) {
    if (meeting.recordingAllowed) return meeting.toObject();
    meeting.recordingAllowed = true;
    meeting.summaryRequested = true;
    meeting.summaryStatus = 'processing';
    await meeting.save();
    await liveService.startAudioEgress(meeting.room, meeting._id.toString());
    emitToMeeting(meeting._id.toString(), 'meeting:recording:approved', {
      meetingId: meeting._id.toString(),
      approvedBy: hostId.toString(),
    });
  } else {
    meeting.recordingAllowed = false;
    await meeting.save();
    emitToMeeting(meeting._id.toString(), 'meeting:recording:stopped', {
      meetingId: meeting._id.toString(),
    });
  }

  return meeting.toObject();
}

async function setMasterMute({ meetingId, hostId, muted }) {
  const meeting = await Meeting.findById(meetingId);
  if (!meeting) throw new Error('Meeting not found');
  if (meeting.host.toString() !== hostId.toString()) throw new Error('Only host can master-mute');
  if (meeting.status !== 'live') throw new Error('Meeting is not live');

  meeting.masterMuted = Boolean(muted);
  await meeting.save();

  const participants = await liveService.getParticipants(meeting.room);
  for (const p of participants) {
    if (p.identity === `user_${hostId}`) continue;
    try {
      await liveService.updateParticipantPermission(meeting.room, p.identity, {
        canPublish: !muted,
        canSubscribe: true,
        canPublishData: true,
      });
    } catch (err) {
      logger.warn(`master-mute update ${p.identity} failed: ${err.message}`);
    }
  }

  emitToMeeting(meeting._id.toString(), 'meeting:master-mute', {
    meetingId: meeting._id.toString(),
    muted: Boolean(muted),
  });

  return meeting.toObject();
}

async function updateCoHosts({ meetingId, hostId, userId, action }) {
  const meeting = await Meeting.findById(meetingId);
  if (!meeting) throw new Error('Meeting not found');
  if (meeting.host.toString() !== hostId.toString()) throw new Error('Only host can manage co-hosts');

  const target = new mongoose.Types.ObjectId(userId);
  const list = meeting.coHosts || [];

  if (action === 'add') {
    if (String(target) === meeting.host.toString()) throw new Error('Host cannot be a co-host');
    if (!list.some((id) => id.toString() === String(target))) list.push(target);
  } else if (action === 'remove') {
    meeting.coHosts = list.filter((id) => id.toString() !== String(target));
  } else {
    throw new Error('Invalid action');
  }

  await meeting.save();

  emitToMeeting(meeting._id.toString(), 'meeting:cohosts:updated', {
    meetingId: meeting._id.toString(),
    coHosts: (meeting.coHosts || []).map(String),
  });

  return meeting.toObject();
}

async function kickParticipant({ meetingId, actorId, identity }) {
  const meeting = await Meeting.findById(meetingId);
  if (!meeting) throw new Error('Meeting not found');
  if (meeting.status !== 'live') throw new Error('Meeting is not live');

  const actorIsHost = meeting.host.toString() === actorId.toString();
  const actorIsCoHost = (meeting.coHosts || []).some((id) => id.toString() === actorId.toString());
  if (!actorIsHost && !actorIsCoHost) throw new Error('Only host or co-host can kick');

  const targetUserId = /^user_/.test(identity) ? identity.replace('user_', '') : null;
  if (targetUserId && targetUserId === meeting.host.toString()) {
    throw new Error('Cannot kick the host');
  }
  if (targetUserId && targetUserId === actorId.toString()) {
    throw new Error('Cannot kick yourself');
  }
  if (targetUserId && (meeting.coHosts || []).some((id) => id.toString() === targetUserId) && !actorIsHost) {
    throw new Error('Only host can kick a co-host');
  }

  await liveService.kick(meeting.room, identity);

  emitToMeeting(meeting._id.toString(), 'participant:kicked', {
    meetingId: meeting._id.toString(),
    identity,
    by: actorId.toString(),
  });

  return { identity, kicked: true };
}

async function inviteByEmail({ meetingId, userId, emails }) {
  const meeting = await Meeting.findById(meetingId);
  if (!meeting) throw new Error('Meeting not found');

  const isHost = meeting.host.toString() === userId.toString();
  const isCoHost = (meeting.coHosts || []).some((id) => id.toString() === userId.toString());
  if (!isHost && !isCoHost) throw new Error('Only host or co-host can send invites');

  const joinUrl = `${process.env.APP_URL || ''}/meet/${meeting.room}`;
  const inviter = await User.findById(userId).select('name email').lean();
  const sent = [];

  for (const email of emails) {
    if (!email || typeof email !== 'string') continue;
    dispatchEmail('meetingInvite', email, {
      name: 'there',
      host: inviter ? inviter.name || inviter.email : 'Host',
      title: meeting.title,
      when: meeting.scheduledAt ? new Date(meeting.scheduledAt).toISOString() : 'Now',
      joinUrl,
    });
    sent.push(email);
  }

  return { sent, joinUrl };
}

async function listMessages({ meetingId, userId, page = 1, limit = 50 }) {
  const meeting = await Meeting.findById(meetingId).lean();
  if (!meeting) throw new Error('Meeting not found');

  const session = await MeetingSession.findOne({
    meeting: meeting._id,
    identity: `user_${userId}`,
  }).lean();
  const isHost = meeting.host.toString() === userId.toString();
  if (!isHost && !session) throw new Error('Not a participant');

  const skip = (Math.max(1, page) - 1) * Math.min(100, Math.max(1, limit));
  const safeLimit = Math.min(100, Math.max(1, limit));

  const [items, total] = await Promise.all([
    MeetingMessage.find({ meeting: meeting._id, deletedAt: null })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate('sender', 'name email avatarUrl')
      .lean(),
    MeetingMessage.countDocuments({ meeting: meeting._id, deletedAt: null }),
  ]);

  return {
    items: items.reverse(),
    meta: { page, limit: safeLimit, total, pages: Math.ceil(total / safeLimit) || 1 },
  };
}

async function sendMessage({ meetingId, userId, body }) {
  if (!body || !body.trim()) throw new Error('body required');
  const meeting = await Meeting.findById(meetingId).lean();
  if (!meeting) throw new Error('Meeting not found');
  if (meeting.status === 'ended' || meeting.status === 'cancelled') throw new Error('Meeting ended');

  const message = await MeetingMessage.create({
    meeting: meeting._id,
    sender: userId,
    body: body.trim(),
  });
  const populated = await MeetingMessage.findById(message._id)
    .populate('sender', 'name email avatarUrl')
    .lean();

  emitToMeeting(meeting._id.toString(), 'meeting:message:new', {
    meetingId: meeting._id.toString(),
    message: populated,
  });

  return populated;
}

function broadcastReaction({ meetingId, user, emoji }) {
  if (!emoji) return;
  const io = getIO();
  if (io) {
    io.of('/meetings').to(`meeting:${meetingId}`).emit('meeting:reaction', {
      meetingId,
      emoji,
      userId: user._id.toString(),
      name: user.name || user.email,
      at: Date.now(),
    });
  }
}

module.exports = {
  listRecordingRequests,
  createRecordingRequest,
  approveRecordingRequest,
  denyRecordingRequest,
  expirePendingRequests,
  toggleRecording,
  setMasterMute,
  updateCoHosts,
  kickParticipant,
  inviteByEmail,
  listMessages,
  sendMessage,
  broadcastReaction,
};