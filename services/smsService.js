const { sendSms, smsLogs, smsStats } = require('../config/hdmBridge');
const { render } = require('../templates/smsTemplates');
const logger = require('../utils/logger');

async function sendRaw({ to, content, sender, type }) {
  const res = await sendSms({ to, content, sender, type });
  logger.info(`SMS ${res && res.status ? res.status : 'sent'}: ${res && res.messageId ? res.messageId : 'unknown'} -> ${to}`);
  return res;
}

async function sendTemplated(templateName, { to, ...data }) {
  const { content } = render(templateName, data);
  return sendRaw({ to, content });
}

async function sendPaymentReceipt(to, data) {
  return sendTemplated('paymentReceipt', { to, ...data });
}

async function sendSubscriptionExpired(to, data) {
  return sendTemplated('subscriptionExpired', { to, ...data });
}

async function sendOtp(to, data) {
  return sendTemplated('otp', { to, ...data });
}

async function logs(params) {
  return smsLogs(params);
}

async function stats() {
  return smsStats();
}

module.exports = {
  sendRaw,
  sendTemplated,
  sendPaymentReceipt,
  sendSubscriptionExpired,
  sendOtp,
  logs,
  stats,
};