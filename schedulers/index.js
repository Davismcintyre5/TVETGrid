const logger = require('../utils/logger');
const resetLimits = require('./resetLimits');
const backupJob = require('./backupJob');
const subscriptionJob = require('./subscriptionJob');
const summaryRetentionJob = require('./summaryRetentionJob');

let started = false;

function start() {
  if (started) return;
  resetLimits.start();
  backupJob.start();
  subscriptionJob.start();
  summaryRetentionJob.start();
  started = true;
  logger.info('Schedulers started');
}

function stop() {
  resetLimits.stop();
  backupJob.stop();
  subscriptionJob.stop();
  summaryRetentionJob.stop();
  started = false;
  logger.info('Schedulers stopped');
}

function refresh() {
  backupJob.refresh();
  subscriptionJob.refresh();
  summaryRetentionJob.refresh();
}

module.exports = { start, stop, refresh };