const cron = require('node-cron');
const { env } = require('../config/env');
const { getRedis } = require('../config/redis');
const { todayKey, secondsUntilMidnight } = require('../utils/dateHelpers');
const logger = require('../utils/logger');

let task = null;

async function tick() {
  const redis = getRedis();
  if (!redis) {
    logger.info('resetLimits: redis disabled, skipping');
    return;
  }
  const yesterday = todayKey(new Date(Date.now() - 24 * 60 * 60 * 1000), env.app.timezone);
  const pattern = `usage:*:*:${yesterday}`;
  let cursor = '0';
  let deleted = 0;
  do {
    const [next, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 500);
    cursor = next;
    if (keys.length) {
      deleted += await redis.del(...keys);
    }
  } while (cursor !== '0');
  logger.info(`resetLimits: cleared ${deleted} keys for ${yesterday}`);
}

function start() {
  if (task) return;
  task = cron.schedule('0 0 * * *', async () => {
    try {
      await tick();
    } catch (err) {
      logger.error(`resetLimits failed: ${err.message}`);
    }
  }, { timezone: env.app.timezone });
  logger.info(`resetLimits scheduled (midnight ${env.app.timezone}, ${secondsUntilMidnight()}s to next)`);
}

function stop() {
  if (task) {
    task.stop();
    task = null;
  }
}

module.exports = { start, stop, tick };