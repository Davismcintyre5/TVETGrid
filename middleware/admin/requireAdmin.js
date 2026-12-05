module.exports = function requireAdmin(req, res, next) {
  if (!req.admin || !['admin', 'superadmin'].includes(req.admin.role)) {
    return res.status(403).json({ success: false, error: 'Admin access required', code: 'NOT_ADMIN' });
  }
  next();
};