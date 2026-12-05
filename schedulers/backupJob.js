const cron = require('node-cron');
const { env } = require('../config/env');
const { getSettings } = require('../utils/settingsLoader');
const backupService = require('../services/backupService');
const logger = require('../utils/logger');

let task = null;

async function refresh() {
  if (task) {
    task.stop();
    task = null;
  }
  let cfg;
  try {
    const s = await getSettings();
    cfg = s.backup || {};
  } catch (err) {
    logger.warn(`backupJob refresh read failed: ${err.message}`);
    cfg = { enabled: false };
  }
  if (!cfg.enabled) {
    logger.info('backupJob disabled');
    return;
  }
  task = cron.schedule(cfg.cron || '0 2 * * *', async () => {
    let live;
    try {
      const s = await getSettings();
      live = s.backup || {};
    } catch (err) {
      logger.warn(`backupJob tick read failed: ${err.message}`);
      live = cfg;
    }
    if (!live.enabled) {
      logger.info('backupJob tick: disabled, skipping');
      return;
    }
    logger.info('backupJob tick');
    try {
      await backupService.runBackup({
        createdBy: 'scheduler',
        notify: live.emailOnComplete !== false,
      });
      await backupService.pruneBackups().catch((err) => logger.warn(`pruneBackups: ${err.message}`));
    } catch (err) {
      logger.error(`backupJob failed: ${err.message}`);
    }
  }, { timezone: env.app.timezone });
  logger.info(`backupJob scheduled (${cfg.cron})`);
}

function start() {
  refresh().catch((err) => logger.error(`backupJob start: ${err.message}`));
}

function stop() {
  if (task) {
    task.stop();
    task = null;
  }
}

module.exports = { start, stop, refresh };