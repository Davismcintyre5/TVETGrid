const Settings = require('../models/admin/Setting');
const { env } = require('./env');
const logger = require('../utils/logger');

const TTL_MS = 60 * 1000;
let cache = null;
let cacheAt = 0;

const DEFAULTS = {
  summary: {
    enabled: env.summary.enabled,
    recordingEnabled: env.summary.recordingEnabled,
    format: env.summary.format,
    keepTranscript: env.summary.keepTranscript,
    retentionDays: env.summary.retentionDays,
    egressEnabled: env.summary.egressEnabled,
    egressBucket: env.summary.egressBucket,
    egressRegion: env.summary.egressRegion,
    egressAccessKey: env.summary.egressAccessKey,
    egressSecretKey: env.summary.egressSecretKey,
    egressEndpoint: env.summary.egressEndpoint,
  },
  hdmSmartAssistant: {
    baseUrl: env.hdmSmartAssistant.baseUrl,
    apiKey: env.hdmSmartAssistant.apiKey,
    sttEnabled: env.hdmSmartAssistant.sttEnabled,
    ttsEnabled: env.hdmSmartAssistant.ttsEnabled,
    language: env.hdmSmartAssistant.language,
    sttModel: env.hdmSmartAssistant.sttModel,
    ttsVoice: env.hdmSmartAssistant.ttsVoice,
  },
};

function pick(obj, key, fallback) {
  if (obj && obj[key] !== undefined && obj[key] !== null && obj[key] !== '') return obj[key];
  return fallback;
}

async function load() {
  if (cache && Date.now() - cacheAt < TTL_MS) return cache;

  let doc = null;
  try {
    doc = await Settings.findOne().lean();
  } catch (err) {
    logger.warn(`adminConfig read failed: ${err.message}`);
  }

  const s = doc || {};
  const sum = s.summary || {};
  const sa = s.hdmSmartAssistant || {};

  cache = {
    summary: {
      enabled: pick(sum, 'enabled', DEFAULTS.summary.enabled),
      recordingEnabled: pick(sum, 'recordingEnabled', DEFAULTS.summary.recordingEnabled),
      format: pick(sum, 'format', DEFAULTS.summary.format),
      keepTranscript: pick(sum, 'keepTranscript', DEFAULTS.summary.keepTranscript),
      retentionDays: Number(pick(sum, 'retentionDays', DEFAULTS.summary.retentionDays)),
      egressEnabled: pick(sum, 'egressEnabled', DEFAULTS.summary.egressEnabled),
      egressBucket: pick(sum, 'egressBucket', DEFAULTS.summary.egressBucket),
      egressRegion: pick(sum, 'egressRegion', DEFAULTS.summary.egressRegion),
      egressAccessKey: pick(sum, 'egressAccessKey', DEFAULTS.summary.egressAccessKey),
      egressSecretKey: pick(sum, 'egressSecretKey', DEFAULTS.summary.egressSecretKey),
      egressEndpoint: pick(sum, 'egressEndpoint', DEFAULTS.summary.egressEndpoint),
    },
    hdmSmartAssistant: {
      baseUrl: pick(sa, 'baseUrl', DEFAULTS.hdmSmartAssistant.baseUrl),
      apiKey: pick(sa, 'apiKey', DEFAULTS.hdmSmartAssistant.apiKey),
      sttEnabled: pick(sa, 'sttEnabled', DEFAULTS.hdmSmartAssistant.sttEnabled),
      ttsEnabled: pick(sa, 'ttsEnabled', DEFAULTS.hdmSmartAssistant.ttsEnabled),
      language: pick(sa, 'language', DEFAULTS.hdmSmartAssistant.language),
      sttModel: pick(sa, 'sttModel', DEFAULTS.hdmSmartAssistant.sttModel),
      ttsVoice: pick(sa, 'ttsVoice', DEFAULTS.hdmSmartAssistant.ttsVoice),
    },
  };

  cacheAt = Date.now();
  return cache;
}

async function getAll() {
  return load();
}

async function getSummary() {
  return (await load()).summary;
}

async function getSmartAssistant() {
  return (await load()).hdmSmartAssistant;
}

function invalidate() {
  cache = null;
  cacheAt = 0;
}

module.exports = {
  getAll,
  getSummary,
  getSmartAssistant,
  invalidate,
};