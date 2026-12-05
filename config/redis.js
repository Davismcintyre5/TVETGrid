const Redis = require('ioredis');
const { env } = require('./env');
const logger = require('../utils/logger');

let client = null;

function getRedis() {
  if (!env.redis.enabled) return null;
  if (client) return client;

  client = new Redis(env.redis.url, {
    lazyConnect: false,
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    retryStrategy: (times) => Math.min(times * 200, 5000),
  });

  client.on('connect', () => logger.info('Redis connected'));
  client.on('ready', () => logger.info('Redis ready'));
  client.on('error', (err) => logger.error(`Redis error: ${err.message}`));
  client.on('close', () => logger.warn('Redis connection closed'));
  client.on('reconnecting', () => logger.warn('Redis reconnecting'));

  return client;
}

async function pingRedis() {
  const c = getRedis();
  if (!c) return { enabled: false, status: 'skip' };
  try {
    const t0 = Date.now();
    const pong = await c.ping();
    return { enabled: true, status: pong === 'PONG' ? 'up' : 'down', pingMs: Date.now() - t0 };
  } catch (err) {
    return { enabled: true, status: 'down', error: err.message };
  }
}

async function closeRedis() {
  if (client) {
    await client.quit().catch(() => {});
    client = null;
  }
}

module.exports = { getRedis, pingRedis, closeRedis };