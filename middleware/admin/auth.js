const { verifyAccess } = require('../../utils/verifyToken');

module.exports = function adminAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ success: false, error: 'Missing token', code: 'NO_TOKEN' });
  }
  try {
    const payload = verifyAccess(token);
    if (!['admin', 'superadmin'].includes(payload.role)) {
      return res.status(403).json({ success: false, error: 'Admin only', code: 'NOT_ADMIN' });
    }
    req.admin = { id: payload.id, email: payload.email, role: payload.role };
    return next();
  } catch (err) {
    const code = err?.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'BAD_TOKEN';
    return res.status(401).json({
      success: false,
      error: err?.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token',
      code,
    });
  }
};