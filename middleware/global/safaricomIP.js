const SAFARICOM_IPS = [
  '196.201.214.200', '196.201.214.206', '196.201.213.114',
  '196.201.214.207', '196.201.214.208', '196.201.213.44',
  '196.201.212.127', '196.201.212.138', '196.201.212.129',
  '196.201.212.136', '196.201.212.74', '196.201.212.69',
];

function clientIp(req) {
  const xf = req.headers['x-forwarded-for'];
  if (xf) return String(xf).split(',')[0].trim().replace('::ffff:', '');
  return (req.ip || '').replace('::ffff:', '');
}

module.exports = function safaricomIP(req, res, next) {
  const ip = clientIp(req);
  if (!SAFARICOM_IPS.includes(ip)) {
    return res.status(403).json({ success: false, error: 'Forbidden source', code: 'IP_BLOCKED' });
  }
  req.clientIp = ip;
  next();
};

module.exports.SAFARICOM_IPS = SAFARICOM_IPS;