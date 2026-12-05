const cron = require('node-cron');
const { env } = require('../config/env');
const { getSummaryConfig } = require('../config/summary');
const Meeting = require('../models/client/Meeting');
const MeetingRecordingRequest = require('../models/client/MeetingRecordingRequest');
const uploadService = require('../services/uploadService');
const logger = require('../utils/logger');

let task = null;

async function prune() {
  const cfg = await getSummaryConfig();
  const days = Number(cfg.retentionDays || 90);
  if (!days || days <= 0) {
    logger.info('summaryRetentionJob: retention disabled');
    return 0;
  }
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const stale = await Meeting.find({
    summaryStatus: 'ready',
    endedAt: { $ne: null, $lte: cutoff },
    summaryUrl: { $ne: '' },
  }).lean();

  let removed = 0;
  for (const m of stale) {
    if (m.summaryPublicId) {
      try {
        await uploadService.destroy(m.summaryPublicId, 'raw');
      } catch (err) {
        logger.warn(`summaryRetentionJob destroy ${m._id}: ${err.message}`);
      }
    }
    await Meeting.updateOne(
      { _id: m._id },
      {
        $set: {
          summaryUrl: '',
          summaryPublicId: '',
          transcriptUrl: '',
          summaryStatus: 'none',
          summaryFormat: '',
          recordingAllowed: false,
        },
      }
    );
    await MeetingRecordingRequest.deleteMany({ meeting: m._id });
    removed += 1;
  }
  if (removed) logger.info(`summaryRetentionJob: pruned ${removed} summaries`);
  return removed;
}

function start() {
  if (task) return;
  task = cron.schedule('30 2 * * *', async () => {
    try {
      await prune();
    } catch (err) {
      logger.error(`summaryRetentionJob failed: ${err.message}`);
    }
  }, { timezone: env.app.timezone });
  logger.info('summaryRetentionJob scheduled (daily 02:30)');
}

function stop() {
  if (task) {
    task.stop();
    task = null;
  }
}

function refresh() {
  start();
}

module.exports = { start, stop, refresh, prune };