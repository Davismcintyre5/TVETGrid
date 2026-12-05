const os = require('node:os');
const mongoose = require('mongoose');
const { env } = require('../../config/env');
const { getRedis } = require('../../config/redis');
const { cloudinaryStatus } = require('../../config/cloudinary');
const { hdmBridgeStatus } = require('../../config/hdmBridge');
const { hdmaiStatus } = require('../../config/hdmai');
const hdmSmartAssistant = require('../../config/hdmSmartAssistant');
const { livekitStatus } = require('../../config/livekit');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

async function checkDatabase() {
  const started = Date.now();
  const stateMap = { 0: 'down', 1: 'up', 2: 'connecting', 3: 'disconnecting' };
  const status = stateMap[mongoose.connection.readyState] || 'unknown';
  const result = {
    status,
    type: 'MongoDB',
    host: mongoose.connection.host || '',
    database: mongoose.connection.name || '',
    pingMs: null,
    collections: null,
    documents: null,
  };

  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) return result;

  try {
    await mongoose.connection.db.admin().ping();
    result.pingMs = Date.now() - started;
    const collections = await mongoose.connection.db.listCollections().toArray();
    result.collections = collections.length;
    const counts = await Promise.all(collections.map((collection) =>
      mongoose.connection.db.collection(collection.name).estimatedDocumentCount()
    ));
    result.documents = counts.reduce((total, count) => total + count, 0);
  } catch (err) {
    if (result.pingMs === null) result.status = 'down';
    result.error = err.message;
  }

  return result;
}

async function checkRedis() {
  if (!env.redis.enabled) {
    return { status: 'skip', enabled: false, host: '', memoryUsed: null };
  }

  let host;
  try {
    host = new URL(env.redis.url).host;
  } catch (err) {
    return { status: 'down', enabled: true, host: '', memoryUsed: null, error: err.message };
  }

  try {
    const client = getRedis();
    if (!client) return { status: 'down', enabled: true, host, memoryUsed: null };
    const started = Date.now();
    await client.ping();
    let memoryUsed = null;
    try {
      const info = await client.info('memory');
      const match = /used_memory_human:([^\r\n]+)/.exec(info);
      if (match) memoryUsed = match[1].trim();
    } catch (err) {
      return {
        status: 'up',
        enabled: true,
        host,
        pingMs: Date.now() - started,
        memoryUsed,
        error: err.message,
      };
    }

    return { status: 'up', enabled: true, host, pingMs: Date.now() - started, memoryUsed };
  } catch (err) {
    return { status: 'down', enabled: true, host, memoryUsed: null, error: err.message };
  }
}

async function collectCounts() {
  try {
    const db = mongoose.connection.db;
    const [users, admins, courses, notes, papers, meetings, quizzes] = await Promise.all([
      db.collection('users').countDocuments(),
      db.collection('admins').countDocuments(),
      db.collection('courses').countDocuments(),
      db.collection('notes').countDocuments(),
      db.collection('papers').countDocuments(),
      db.collection('meetings').countDocuments(),
      db.collection('quizzes').countDocuments(),
    ]);
    return {
      users,
      admins,
      courses,
      subjects: 0,
      lessons: 0,
      notes,
      papers,
      attempts: quizzes,
      meetings,
      progress: 0,
    };
  } catch (err) {
    return { error: err.message };
  }
}

function collectMetrics() {
  const memory = process.memoryUsage();
  const cpus = os.cpus();
  const roundMb = (bytes) => Math.round(bytes / 1024 / 1024);
  const uptimeSeconds = Math.floor(process.uptime());
  const days = Math.floor(uptimeSeconds / 86400);
  const hours = Math.floor((uptimeSeconds % 86400) / 3600);
  const minutes = Math.floor((uptimeSeconds % 3600) / 60);
  const uptimeHuman = days
    ? `${days}d ${hours}h ${minutes}m`
    : hours
      ? `${hours}h ${minutes}m`
      : `${minutes}m ${uptimeSeconds % 60}s`;

  return {
    node: process.version,
    platform: os.platform(),
    platformFull: `${os.type()} ${os.release()}`,
    arch: process.arch,
    hostname: os.hostname(),
    pid: process.pid,
    uptimeSeconds,
    uptimeHuman,
    startedAt: new Date(Date.now() - process.uptime() * 1000).toISOString(),
    cpu: {
      cores: cpus.length,
      model: cpus[0]?.model?.trim() || '',
      loadAvg: os.loadavg().map((value) => Number(value.toFixed(2))),
    },
    memory: {
      rssMb: roundMb(memory.rss),
      heapUsedMb: roundMb(memory.heapUsed),
      heapTotalMb: roundMb(memory.heapTotal),
      externalMb: roundMb(memory.external),
      freeSystemMb: roundMb(os.freemem()),
      totalSystemMb: roundMb(os.totalmem()),
    },
  };
}

const ping = (req, res) => res.status(200).json({
  success: true,
  status: 'ok',
  uptime: Math.floor(process.uptime()),
  timestamp: new Date().toISOString(),
});

const details = asyncHandler(async (req, res) => {
  const started = Date.now();
  const [database, redis] = await Promise.all([checkDatabase(), checkRedis()]);
  const cloudinary = cloudinaryStatus();
  const hdmBridge = hdmBridgeStatus();
  const hdmai = hdmaiStatus();
  const assistant = await hdmSmartAssistant.status();
  const livekit = livekitStatus();
  const services = [database, redis, cloudinary, hdmBridge, hdmai, assistant, livekit];
  const up = services.filter((service) =>
    service.status === 'up' || service.status === 'configured'
  ).length;
  const metrics = collectMetrics();
  const degraded = database.status !== 'up' ||
    (redis.enabled && redis.status !== 'up') ||
    [cloudinary, hdmBridge, hdmai, assistant, livekit].some((service) => service.status === 'missing');
  const counts = mongoose.connection.readyState === 1 && mongoose.connection.db
    ? await collectCounts()
    : null;

  return res.status(200).json(ApiResponse.ok({
    status: degraded ? 'degraded' : 'healthy',
    overall: { up, total: services.length },
    timestamp: new Date().toISOString(),
    checkedInMs: Date.now() - started,
    version: {
      name: env.app.name,
      version: process.env.npm_package_version || '1.0.0',
      env: env.app.nodeEnv,
      node: process.version,
    },
    server: {
      status: 'up',
      appName: env.app.name,
      url: env.app.apiUrl,
      env: env.app.nodeEnv,
      version: process.env.npm_package_version || '1.0.0',
      ...metrics,
    },
    database,
    redis,
    cloudinary,
    hdmBridge,
    hdmai,
    hdmSmartAssistant: assistant,
    livekit,
    queues: {
      status: env.redis.enabled ? redis.status : 'skip',
      queues: [],
    },
    activity: {
      attempts24h: 0,
      meetings24h: 0,
      invites24h: 0,
    },
    cors: env.cors.origins,
    config: {
      siteName: env.app.name,
      appUrl: env.app.appUrl,
      adminUrl: env.app.adminUrl,
      maintenanceMode: env.maintenance.mode,
      publicMaintenanceMode: env.maintenance.mode,
      portalMaintenanceMode: env.maintenance.mode,
      rateLimit: {
        windowMs: env.rateLimit.windowMs,
        max: env.rateLimit.max,
        authMax: env.rateLimit.authMax,
      },
      keepAlive: {
        enabled: env.keepAlive.enabled,
        verbose: env.keepAlive.verbose,
      },
    },
    events: null,
    counts,
  }, 'Health details'));
});

module.exports = { ping, details };
