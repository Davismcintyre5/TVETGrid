const { env } = require('../../config/env');

const ALLOW = ['/api/public/health', '/api/admin/auth/login'];

module.exports = function maintenance(req, res, next) {
  if (!env.maintenance.mode) return next();
  if (ALLOW.some((p) => req.path.startsWith(p))) return next();
  return res.status(503).json({
    success: false,
    error: env.maintenance.message,
    code: 'MAINTENANCE',
  });
};