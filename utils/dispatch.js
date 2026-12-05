const emailService = require('../services/emailService');
const smsService = require('../services/smsService');
const Admin = require('../models/admin/Admin');
const logger = require('./logger');

function dispatchEmail(template, to, data = {}) {
  if (!to) return;
  Promise.resolve()
    .then(() => emailService.sendTemplated(template, { to, ...data }))
    .catch((err) => logger.warn(`email ${template} -> ${to} failed: ${err.message}`));
}

function dispatchSms(template, to, data = {}) {
  if (!to) return;
  Promise.resolve()
    .then(() => smsService.sendTemplated(template, { to, ...data }))
    .catch((err) => logger.warn(`sms ${template} -> ${to} failed: ${err.message}`));
}

async function getAdminRecipients() {
  const admins = await Admin.find({ active: true, emailVerified: true })
    .select('email name')
    .lean();
  return admins.filter((a) => a.email);
}

function dispatchEmailToAdmins(template, data = {}) {
  Promise.resolve()
    .then(async () => {
      const recipients = await getAdminRecipients();
      if (!recipients.length) {
        logger.warn(`admin email ${template}: no recipients`);
        return;
      }
      for (const a of recipients) {
        dispatchEmail(template, a.email, { name: a.name || 'Admin', ...data });
      }
    })
    .catch((err) => logger.warn(`admin email ${template} failed: ${err.message}`));
}

function dispatchSmsToAdmins(template, data = {}) {
  Promise.resolve()
    .then(async () => {
      const recipients = await Admin.find({ active: true, emailVerified: true })
        .select('email name phone')
        .lean();
      for (const a of recipients) {
        if (a.phone) dispatchSms(template, a.phone, { name: a.name || 'Admin', ...data });
      }
    })
    .catch((err) => logger.warn(`admin sms ${template} failed: ${err.message}`));
}

module.exports = {
  dispatchEmail,
  dispatchSms,
  dispatchEmailToAdmins,
  dispatchSmsToAdmins,
  getAdminRecipients,
};