const axios = require('axios');
const { env } = require('./env');
const logger = require('../utils/logger');

let timer = null;
let initialTimer = null;

const URL = `${env.app.apiUrl}/health`;
const INITIAL_DELAY_MS = 60 * 1000;
const INTERVAL_MS = 10 * 60 * 1000;

async function ping() {
  try {
    const { status } = await axios.get(URL, { timeout: 15000 });
    if (env.keepAlive.verbose) logger.debug(`keep-alive ping ${status}: ${URL}`);
  } catch (err) {
    logger.warn(`keep-alive ping failed: ${err.message}`);
  }
}

function start() {
  if (!env.keepAlive.enabled) {
    if (env.keepAlive.verbose) logger.info('Keep-alive disabled');
    return;
  }
  if (timer || initialTimer) return;

  initialTimer = setTimeout(() => {
    initialTimer = null;
    ping();
    timer = setInterval(ping, INTERVAL_MS);
  }, INITIAL_DELAY_MS);

  logger.info(`Keep-alive started (${URL}) first in 60s, then every 10m`);
}

function stop() {
  if (initialTimer) {
    clearTimeout(initialTimer);
    initialTimer = null;
  }
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

module.exports = { start, stop, ping };