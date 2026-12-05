const rateLimit = require('express-rate-limit');
const { env } = require('../../config/env');

const base = {
  windowMs: env.rateLimit.windowMs,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests', code: 'RATE_LIMIT' },
};

const globalLimiter = rateLimit({ ...base, max: env.rateLimit.max });

const authLimiter = rateLimit({
  ...base,
  max: env.rateLimit.authMax,
  message: { success: false, error: 'Too many auth attempts', code: 'AUTH_RATE_LIMIT' },
});

const aiLimiter = rateLimit({
  ...base,
  max: env.rateLimit.aiMax,
  message: { success: false, error: 'Too many AI requests', code: 'AI_RATE_LIMIT' },
});

module.exports = { globalLimiter, authLimiter, aiLimiter };