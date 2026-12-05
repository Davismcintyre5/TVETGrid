const { verifyAccess } = require('../../utils/verifyToken');

module.exports = function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ success: false, error: 'Missing token', code: 'NO_TOKEN' });
  }
  try {
    const payload = verifyAccess(token);
    req.user = { id: payload.id, email: payload.email, role: payload.role || 'student' };
    return next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Invalid token', code: 'BAD_TOKEN' });
  }
};