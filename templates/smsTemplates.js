const { substitute } = require('./emailTemplates');

const MAX = 160;

function clamp(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  return t.length <= MAX ? t : t.slice(0, MAX - 1) + '…';
}

function paymentReceipt({ appName = 'TvetGrid', invoiceNumber, amount, currency = 'KES' }) {
  return {
    content: clamp(`${appName}: Payment of ${currency} ${amount} received for ${invoiceNumber}. Thank you.`),
  };
}

function subscriptionExpired({ appName = 'TvetGrid', plan, appUrl = '' }) {
  return {
    content: clamp(`${appName}: Your ${plan} subscription has expired. You are now on the free plan. Upgrade: ${appUrl}/subscription`),
  };
}

function otp({ appName = 'TvetGrid', code }) {
  return {
    content: clamp(`${appName}: Your verification code is ${code}. Expires in 10 minutes. Do not share.`),
  };
}

const templates = {
  paymentReceipt,
  subscriptionExpired,
  otp,
};

function render(templateName, data = {}) {
  const builder = templates[templateName];
  if (!builder) throw new Error(`Unknown SMS template: ${templateName}`);
  const out = builder(data);
  return { content: substitute(out.content, data) };
}

module.exports = {
  clamp,
  paymentReceipt,
  subscriptionExpired,
  otp,
  render,
  MAX,
};