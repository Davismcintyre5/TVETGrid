const {
  isConfigured,
  getEgressClient,
  getRoomClient,
  createToken,
  ensureRoom,
  removeParticipant,
} = require('../config/livekit');
const sa = require('../config/hdmSmartAssistant');
const { getSummaryConfig } = require('../config/summary');
const aiService = require('./aiService');
const uploadService = require('./uploadService');
const planService = require('./planService');
const Meeting = require('../models/client/Meeting');
const MeetingSession = require('../models/client/MeetingSession');
const { getRedis } = require('../config/redis');
const { todayKey, secondsUntilMidnight } = require('../utils/dateHelpers');
const { getIO } = require('../config/socket');
const logger = require('../utils/logger');

async function mintToken({ identity, name, room, metadata }) {
  await ensureRoom(room);
  return createToken({ identity, name, room, metadata });
}

async function kick(room, identity) {
  return removeParticipant(room, identity);
}

async function getParticipants(room) {
  if (!isConfigured()) return [];
  try {
    const svc = getRoomClient();
    return await svc.listParticipants(room);
  } catch {
    return [];
  }
}

async function updateParticipantPermission(room, identity, permission) {
  if (!isConfigured()) throw new Error('LiveKit not configured');
  const svc = getRoomClient();
  return svc.updateParticipant(room, identity, { permission });
}

async function startAudioEgress(room, meetingId) {
  if (!isConfigured()) throw new Error('LiveKit not configured');
  const cfg = await getSummaryConfig();
  if (!cfg.egressEnabled) throw new Error('Egress disabled');
  if (!cfg.recordingEnabled) throw new Error('Recording disabled by admin');

  const client = getEgressClient();
  const info = await client.startRoomCompositeEgress(room, {
    audioOnly: true,
    file: {
      filepath: `summaries/${meetingId}-${Date.now()}.ogg`,
      output: {
        case: 's3',
        value: {
          accessKey: cfg.egressAccessKey,
          secret: cfg.egressSecretKey,
          bucket: cfg.egressBucket,
          region: cfg.egressRegion,
          endpoint: cfg.egressEndpoint || undefined,
          forcePathStyle: true,
        },
      },
    },
  });
  logger.info(`Egress started: ${info.egressId} for ${meetingId}`);
  return info;
}

async function buildSummaryFromAudio({ audioBuffer, mimeType, meetingId, title }) {
  const sttRes = await sa.stt({ audio: audioBuffer, mimeType, lang: 'en' });
  const transcript = sttRes.text || sttRes.transcript || (sttRes.data && sttRes.data.text) || '';
  if (!transcript) throw new Error('Empty transcript');

  const summary = await aiService.summarize(transcript);
  const text = summary.reply || '';
  const buffer = Buffer.from(text, 'utf8');

  const cfg = await getSummaryConfig();
  const upload = await uploadService.uploadSummary(buffer, {
    meetingId,
    format: cfg.format === 'pdf' ? 'pdf' : 'txt',
  });

  logger.info(`Summary ready for ${meetingId} (${title || ''})`);
  return {
    transcript,
    summary: text,
    summaryUrl: upload.url,
    summaryPublicId: upload.publicId,
    format: cfg.format,
  };
}

async function closeOpenSessions(meetingId) {
  const now = new Date();
  const open = await MeetingSession.find({ meeting: meetingId, leftAt: null }).lean();
  for (const s of open) {
    const secs = Math.max(0, Math.floor((now - new Date(s.joinedAt)) / 1000));
    await MeetingSession.updateOne(
      { _id: s._id },
      { $set: { leftAt: now, durationSeconds: secs } }
    );
  }
  return open.length;
}

async function meterMinutes({ meetingId, identity, seconds }) {
  if (!seconds || seconds <= 0) return { added: 0 };
  const redis = getRedis();
  if (!redis) return { added: 0 };

  const meeting = await Meeting.findById(meetingId).lean();
  if (!meeting) return { added: 0 };
  const hostId = String(meeting.host);

  const key = `usage:${hostId}:min:${todayKey()}`;
  const total = await redis.incrby(key, seconds);
  if (total === seconds) await redis.expire(key, secondsUntilMidnight());

  await Meeting.updateOne(
    { _id: meetingId },
    { $inc: { totalParticipantMinutes: Math.round(seconds / 60) } }
  );

  const host = await require('../models/client/User').findById(meeting.host).lean();
  const features = host ? await planService.resolveFeatures(host.plan || 'free') : null;
  const limitSeconds = features && features.minutesLimit > 0 ? features.minutesLimit * 60 : 0;

  const io = getIO();
  if (limitSeconds > 0) {
    const usedMin = Math.floor(total / 60);
    const limitMin = Math.floor(limitSeconds / 60);
    const warnAt = Math.ceil(limitSeconds * 0.9);

    if (total >= limitSeconds) {
      if (io) io.of('/meetings').to(`user:${hostId}`).emit('minutes:exceeded', { used: usedMin, limit: limitMin });
      return { added: seconds, used: total, limit: limitSeconds, exceeded: true, host };
    }
    if (total >= warnAt && total - seconds < warnAt) {
      if (io) io.of('/meetings').to(`user:${hostId}`).emit('minutes:warning', { used: usedMin, limit: limitMin });
    }
  }

  return { added: seconds, used: total, limit: limitSeconds, exceeded: false, host };
}

module.exports = {
  mintToken,
  kick,
  getParticipants,
  updateParticipantPermission,
  startAudioEgress,
  buildSummaryFromAudio,
  closeOpenSessions,
  meterMinutes,
};