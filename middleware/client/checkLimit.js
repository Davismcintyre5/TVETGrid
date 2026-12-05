const { getRedis } = require('../../config/redis');
const { todayKey } = require('../../utils/dateHelpers');

const FEATURE_KEYS = {
  ai: 'ai',
  meeting: 'min',
  minutes: 'min',
  hosts: 'host',
};

function keyFor(userId, feature, date) {
  const suffix = FEATURE_KEYS[feature] || feature;
  return `usage:${userId}:${suffix}:${date}`;
}

async function getUsage(userId, feature, date = todayKey()) {
  const redis = getRedis();
  if (!redis) return 0;
  const val = await redis.get(keyFor(userId, feature, date));
  return Number(val || 0);
}

async function incrUsage(userId, feature, amount = 1, ttlSeconds) {
  const redis = getRedis();
  if (!redis) return 0;
  const key = keyFor(userId, feature);
  const next = await redis.incrby(key, amount);
  if (next === amount || ttlSeconds) {
    await redis.expire(key, ttlSeconds || 24 * 60 * 60);
  }
  return next;
}

function checkLimit(feature, { limitResolver, warningRatio = 0.9 } = {}) {
  return async function limitMiddleware(req, res, next) {
    try {
      if (!req.user) return next();
      const plan = req.user.plan || {};
      const limit = await limitResolver(req, feature, plan);
      if (limit == null || limit < 0) return next();

      const used = await getUsage(req.user.id, feature);
      if (used >= limit) {
        return res.status(402).json({
          success: false,
          error: 'Daily limit reached',
          code: 'LIMIT_EXCEEDED',
          feature,
          used,
          limit,
        });
      }
      if (used + 1 >= Math.ceil(limit * warningRatio)) {
        res.setHeader('X-Limit-Warning', `${feature} ${used + 1}/${limit}`);
      }
      res.setHeader('X-Limit-Remaining', String(Math.max(0, limit - used - 1)));
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { checkLimit, getUsage, incrUsage, keyFor, FEATURE_KEYS };