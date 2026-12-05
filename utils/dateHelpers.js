function startOfDay(date = new Date(), timeZone = 'Africa/Nairobi') {
  const d = new Date(date);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  return new Date(`${get('year')}-${get('month')}-${get('day')}T00:00:00.000Z`);
}

function todayKey(date = new Date(), timeZone = 'Africa/Nairobi') {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(date));
}

function secondsUntilMidnight(date = new Date(), timeZone = 'Africa/Nairobi') {
  const now = new Date(date);
  const next = new Date(startOfDay(now, timeZone).getTime() + 24 * 60 * 60 * 1000);
  return Math.max(1, Math.floor((next.getTime() - now.getTime()) / 1000));
}

function addMinutes(date, minutes) {
  return new Date(new Date(date).getTime() + minutes * 60 * 1000);
}

function addDays(date, days) {
  return new Date(new Date(date).getTime() + days * 24 * 60 * 60 * 1000);
}

function humanDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${sec}s`;
  return `${sec}s`;
}

module.exports = {
  startOfDay,
  todayKey,
  secondsUntilMidnight,
  addMinutes,
  addDays,
  humanDuration,
};