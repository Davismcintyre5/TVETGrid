const { AccessToken, RoomServiceClient, EgressClient } = require('livekit-server-sdk');
const { env } = require('./env');
const logger = require('../utils/logger');

function isConfigured() {
  return Boolean(env.livekit.url && env.livekit.apiKey && env.livekit.apiSecret);
}

function getRoomClient() {
  if (!isConfigured()) return null;
  return new RoomServiceClient(env.livekit.url, env.livekit.apiKey, env.livekit.apiSecret);
}

function getEgressClient() {
  if (!isConfigured()) return null;
  return new EgressClient(env.livekit.url, env.livekit.apiKey, env.livekit.apiSecret);
}

async function createToken({ identity, name, room, ttl, metadata, canPublish = true, canSubscribe = true }) {
  if (!isConfigured()) throw new Error('LiveKit is not configured');
  const at = new AccessToken(env.livekit.apiKey, env.livekit.apiSecret, {
    identity,
    name,
    ttl: ttl || env.livekit.tokenTtl,
    metadata,
  });
  at.addGrant({
    roomJoin: true,
    room,
    canPublish,
    canSubscribe,
  });
  return at.toJwt();
}

async function ensureRoom(room) {
  const svc = getRoomClient();
  if (!svc) throw new Error('LiveKit is not configured');
  try {
    const rooms = await svc.listRooms([room]);
    if (!rooms || rooms.length === 0) {
      await svc.createRoom({ name: room });
      logger.info(`LiveKit room created: ${room}`);
    }
    return true;
  } catch (err) {
    logger.error(`LiveKit ensureRoom error: ${err.message}`);
    throw err;
  }
}

async function removeParticipant(room, identity) {
  const svc = getRoomClient();
  if (!svc) throw new Error('LiveKit is not configured');
  return svc.removeParticipant(room, identity);
}

function livekitStatus() {
  return {
    status: isConfigured() ? 'configured' : 'missing',
    url: env.livekit.url || null,
    tokenTtl: env.livekit.tokenTtl,
  };
}

module.exports = {
  isConfigured,
  getRoomClient,
  getEgressClient,
  createToken,
  ensureRoom,
  removeParticipant,
  livekitStatus,
};