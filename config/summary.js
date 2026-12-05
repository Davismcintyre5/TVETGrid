const adminConfig = require('./adminConfig');

async function getSummaryConfig() {
  return adminConfig.getSummary();
}

async function status() {
  const c = await getSummaryConfig();
  return {
    status: c.enabled ? (c.egressEnabled ? 'configured' : 'partial') : 'skip',
    enabled: c.enabled,
    recordingEnabled: c.recordingEnabled,
    format: c.format,
    keepTranscript: c.keepTranscript,
    retentionDays: c.retentionDays,
    egressEnabled: c.egressEnabled,
    egressBucket: c.egressBucket || null,
  };
}

module.exports = { getSummaryConfig, status };