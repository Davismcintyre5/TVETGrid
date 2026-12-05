const fs = require('fs');
const path = require('path');
const { env } = require('../config/env');

const levels = { error: 0, warn: 1, info: 2, debug: 3 };
const current = levels[env.logging.level] ?? levels.info;

const dir = path.isAbsolute(env.logging.dir)
  ? env.logging.dir
  : path.join(process.cwd(), env.logging.dir);

function ensureDir() {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function write(level, msg) {
  if (levels[level] > current) return;
  const line = `[${new Date().toISOString()}] [${level.toUpperCase()}] ${msg}\n`;
  try {
    ensureDir();
    fs.appendFileSync(path.join(dir, 'app.log'), line);
  } catch {}
  const out = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
  out(line.trim());
}

const logger = {
  error: (m) => write('error', typeof m === 'string' ? m : JSON.stringify(m)),
  warn: (m) => write('warn', typeof m === 'string' ? m : JSON.stringify(m)),
  info: (m) => write('info', typeof m === 'string' ? m : JSON.stringify(m)),
  debug: (m) => write('debug', typeof m === 'string' ? m : JSON.stringify(m)),
};

module.exports = logger;