function isEmail(v) {
  return typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

function isPhoneKE(v) {
  if (typeof v !== 'string') return false;
  const p = v.replace(/\D/g, '');
  return /^(2547\d{8}|2541\d{8}|07\d{8}|01\d{8})$/.test(p);
}

function normalizePhoneKE(v) {
  let p = String(v || '').replace(/\D/g, '');
  if (p.startsWith('0')) p = '254' + p.slice(1);
  else if (p.startsWith('7') || p.startsWith('1')) p = '254' + p;
  return p;
}

function isStrongPassword(v) {
  return typeof v === 'string' && v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v);
}

function isMongoId(v) {
  return typeof v === 'string' && /^[a-fA-F0-9]{24}$/.test(v);
}

function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

function clampNumber(v, min, max, fallback = min) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

module.exports = {
  isEmail,
  isPhoneKE,
  normalizePhoneKE,
  isStrongPassword,
  isMongoId,
  isNonEmptyString,
  clampNumber,
};