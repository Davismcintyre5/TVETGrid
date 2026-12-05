const { verifyAccess } = require('../../utils/verifyToken');

module.exports = function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try {
      const payload = verifyAccess(token);
      req.user = { id: payload.id, email: payload.email, role: payload.role || 'student' };
    } catch {
      req.user = null;
    }
  }
  next();
};