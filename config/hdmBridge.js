const axios = require('axios');
const { env } = require('./env');
const logger = require('../utils/logger');

const client = axios.create({
  baseURL: env.hdmBridge.apiUrl,
  timeout: 20000,
  headers: {
    Authorization: `Bearer ${env.hdmBridge.apiKey}`,
    'Content-Type': 'application/json',
  },
});

async function sendEmail({ to, subject, htmlBody, textBody, from, fromName, replyTo, templateId }) {
  if (!env.hdmBridge.apiKey) throw new Error('HDM_API_KEY is not set');
  const payload = {
    from: from || env.hdmBridge.fromEmail,
    fromName: fromName || env.hdmBridge.fromName,
    to,
    subject,
    htmlBody,
  };
  if (textBody) payload.textBody = textBody;
  if (replyTo) payload.replyTo = replyTo;
  if (templateId) payload.templateId = templateId;
  const { data } = await client.post('/emails/send', payload);
  return data;
}

async function sendSms({ to, content, sender, type }) {
  if (!env.hdmBridge.apiKey) throw new Error('HDM_API_KEY is not set');
  if (!env.hdmBridge.smsEnabled) throw new Error('SMS is disabled');
  const payload = {
    to,
    content,
    sender: sender || env.hdmBridge.smsSender,
  };
  if (type) payload.type = type;
  const { data } = await client.post('/sms/send', payload);
  return data;
}

async function emailStatus(messageId) {
  const { data } = await client.get(`/emails/status/${messageId}`);
  return data;
}

async function emailLogs(params = {}) {
  const { data } = await client.get('/logs', { params });
  return data;
}

async function smsLogs(params = {}) {
  const { data } = await client.get('/sms/logs', { params });
  return data;
}

async function smsStats() {
  const { data } = await client.get('/sms/stats');
  return data;
}

function hdmBridgeStatus() {
  const ok = Boolean(env.hdmBridge.apiKey && env.hdmBridge.fromEmail);
  return {
    status: ok ? 'configured' : 'missing',
    fromEmail: env.hdmBridge.fromEmail || null,
    fromName: env.hdmBridge.fromName || null,
    smsEnabled: env.hdmBridge.smsEnabled,
    smsSender: env.hdmBridge.smsSender,
    smsType: env.hdmBridge.smsType,
  };
}

module.exports = {
  client,
  sendEmail,
  sendSms,
  emailStatus,
  emailLogs,
  smsLogs,
  smsStats,
  hdmBridgeStatus,
};