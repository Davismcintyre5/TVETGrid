const BLOCKED_AGENTS = [
  'curl/',
  'wget/',
  'python-requests',
  'scrapy',
  'httpclient',
  'go-http-client',
  'libwww-perl',
];

module.exports = function botProtection(req, res, next) {
  const ua = (req.headers['user-agent'] || '').toLowerCase();
  if (!ua) {
    return res.status(400).json({ success: false, error: 'Missing user agent', code: 'BOT_BLOCKED' });
  }
  for (const b of BLOCKED_AGENTS) {
    if (ua.includes(b)) {
      return res.status(403).json({ success: false, error: 'Blocked client', code: 'BOT_BLOCKED' });
    }
  }
  next();
};