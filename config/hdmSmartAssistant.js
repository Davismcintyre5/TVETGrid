const axios = require('axios');
const FormData = require('form-data');
const { env } = require('./env');
const adminConfig = require('./adminConfig');

const TTS_TIMEOUT_MS = 120000;
const STT_TIMEOUT_MS = 120000;

async function getConfig() {
  return adminConfig.getSmartAssistant();
}

async function status() {
  const c = await getConfig();
  return {
    status: c.baseUrl && c.apiKey ? 'configured' : 'missing',
    baseUrl: c.baseUrl || null,
    sttEnabled: c.sttEnabled,
    ttsEnabled: c.ttsEnabled,
    language: c.language,
    sttModel: c.sttModel,
    ttsVoice: c.ttsVoice,
  };
}

async function authHeaders(extra = {}) {
  const c = await getConfig();
  if (!c.baseUrl) throw new Error('HDM Smart Assistant baseUrl is not set');
  if (!c.apiKey) throw new Error('HDM Smart Assistant apiKey is not set');
  return { 'x-api-key': c.apiKey, ...extra };
}

function normalizeError(err) {
  const res = err && err.response;
  if (res) {
    const data = res.data;
    const message = (data && (data.message || data.error)) || res.statusText || 'HDM Assistant error';
    const code = (data && data.code) || `HTTP_${res.status}`;
    const e = new Error(message);
    e.statusCode = res.status;
    e.code = code;
    return e;
  }
  return err;
}

async function stt({ audio, mimeType, lang, filename = 'audio.webm' }) {
  const c = await getConfig();
  if (!c.sttEnabled) throw new Error('STT is disabled');

  const useJsonBase64 = Buffer.isBuffer(audio) && audio.length > 0 && mimeType && !filename;
  const url = `${c.baseUrl}/stt`;

  try {
    if (Buffer.isBuffer(audio)) {
      if (useJsonBase64) {
        const { data } = await axios.post(
          url,
          { audio: audio.toString('base64'), mimeType, lang: lang || c.language },
          { headers: await authHeaders({ 'Content-Type': 'application/json' }), timeout: STT_TIMEOUT_MS }
        );
        return data;
      }
      const form = new FormData();
      form.append('audio', audio, { filename, contentType: mimeType || 'audio/webm' });
      if (lang || c.language) form.append('lang', lang || c.language);
      const { data } = await axios.post(url, form, {
        headers: await authHeaders(form.getHeaders()),
        maxBodyLength: Infinity,
        timeout: STT_TIMEOUT_MS,
      });
      return data;
    }

    if (typeof audio === 'string' && audio.startsWith('http')) {
      const fileRes = await axios.get(audio, { responseType: 'arraybuffer', timeout: STT_TIMEOUT_MS });
      return stt({ audio: Buffer.from(fileRes.data), mimeType: fileRes.headers['content-type'], lang, filename });
    }

    throw new Error('stt() requires a Buffer, base64 string, or URL');
  } catch (err) {
    throw normalizeError(err);
  }
}

async function tts({ text, voice, format = 'mp3' }) {
  const c = await getConfig();
  if (!c.ttsEnabled) throw new Error('TTS is disabled');
  if (!text) throw new Error('tts() requires text');
  if (text.length > 5000) throw new Error('tts() text exceeds 5000 chars');

  try {
    const { data, headers } = await axios.post(
      `${c.baseUrl}/tts`,
      { text, voice: voice || c.ttsVoice, format },
      {
        headers: await authHeaders({ 'Content-Type': 'application/json' }),
        responseType: 'arraybuffer',
        timeout: TTS_TIMEOUT_MS,
      }
    );
    return { audio: Buffer.from(data), contentType: headers['content-type'] || `audio/${format}` };
  } catch (err) {
    throw normalizeError(err);
  }
}

async function health() {
  const c = await getConfig();
  if (!c.baseUrl) throw new Error('HDM Smart Assistant baseUrl is not set');
  const { data, status: httpStatus } = await axios.get(`${c.baseUrl.replace(/\/api\/support\/?$/, '')}/health`, {
    timeout: 10000,
    validateStatus: () => true,
  });
  return { httpStatus, data };
}

module.exports = { getConfig, status, stt, tts, health };