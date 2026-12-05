const AuditLog = require('../../models/admin/AuditLog');
const logger = require('../../utils/logger');

function auditLog(action, target = null) {
  return async function auditMiddleware(req, res, next) {
    const startedAt = Date.now();
    res.on('finish', async () => {
      try {
        await AuditLog.create({
          admin: req.admin ? req.admin.id : null,
          action,
          target,
          method: req.method,
          path: req.originalUrl,
          statusCode: res.statusCode,
          ip: req.ip,
          requestId: req.id,
          durationMs: Date.now() - startedAt,
          meta: {
            params: req.params,
            query: req.query,
            bodyKeys: req.body ? Object.keys(req.body) : [],
          },
        });
      } catch (err) {
        logger.warn(`auditLog write failed: ${err.message}`);
      }
    });
    next();
  };
}

module.exports = auditLog;