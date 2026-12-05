const { sendEmail, emailStatus, emailLogs } = require('../config/hdmBridge');
const { render } = require('../templates/emailTemplates');
const logger = require('../utils/logger');

async function sendRaw({ to, subject, htmlBody, textBody, from, fromName, replyTo, templateId }) {
  const res = await sendEmail({ to, subject, htmlBody, textBody, from, fromName, replyTo, templateId });
  logger.info(`Email queued: ${res && res.messageId ? res.messageId : 'unknown'} -> ${to}`);
  return res;
}

async function sendTemplated(templateName, { to, ...data }) {
  const { subject, html, text } = await render(templateName, data);
  return sendRaw({ to, subject, htmlBody: html, textBody: text });
}

async function sendVerification(to, data) {
  return sendTemplated('emailVerification', { to, ...data });
}

async function sendPasswordReset(to, data) {
  return sendTemplated('passwordReset', { to, ...data });
}

async function sendPasswordChanged(to, data) {
  return sendTemplated('passwordChanged', { to, ...data });
}

async function sendWelcome(to, data) {
  return sendTemplated('welcome', { to, ...data });
}

async function sendPaymentReceipt(to, data) {
  return sendTemplated('paymentReceipt', { to, ...data });
}

async function sendPaymentFailed(to, data) {
  return sendTemplated('paymentFailed', { to, ...data });
}

async function sendSubscriptionActivated(to, data) {
  return sendTemplated('subscriptionActivated', { to, ...data });
}

async function sendSubscriptionRenewed(to, data) {
  return sendTemplated('subscriptionRenewed', { to, ...data });
}

async function sendSubscriptionExpiringSoon(to, data) {
  return sendTemplated('subscriptionExpiringSoon', { to, ...data });
}

async function sendSubscriptionExpired(to, data) {
  return sendTemplated('subscriptionExpired', { to, ...data });
}

async function sendMeetingInvite(to, data) {
  return sendTemplated('meetingInvite', { to, ...data });
}

async function sendMeetingReminder(to, data) {
  return sendTemplated('meetingReminder', { to, ...data });
}

async function sendMeetingSummaryReady(to, data) {
  return sendTemplated('meetingSummaryReady', { to, ...data });
}

async function sendMeetingSummaryFailed(to, data) {
  return sendTemplated('meetingSummaryFailed', { to, ...data });
}

async function sendMinutesWarning(to, data) {
  return sendTemplated('minutesWarning', { to, ...data });
}

async function sendAiLimitReached(to, data) {
  return sendTemplated('aiLimitReached', { to, ...data });
}

async function sendCourseMilestone(to, data) {
  return sendTemplated('courseMilestone', { to, ...data });
}

async function sendCourseCompleted(to, data) {
  return sendTemplated('courseCompleted', { to, ...data });
}

async function sendCertificateIssued(to, data) {
  return sendTemplated('certificateIssued', { to, ...data });
}

async function sendGroupInvite(to, data) {
  return sendTemplated('groupInvite', { to, ...data });
}

async function sendSecurityAlert(to, data) {
  return sendTemplated('securityAlert', { to, ...data });
}

async function sendMaintenanceNotice(to, data) {
  return sendTemplated('maintenanceNotice', { to, ...data });
}

async function sendLegalUpdate(to, data) {
  return sendTemplated('legalUpdate', { to, ...data });
}

async function status(messageId) {
  return emailStatus(messageId);
}

async function logs(params) {
  return emailLogs(params);
}

module.exports = {
  sendRaw,
  sendTemplated,
  sendVerification,
  sendPasswordReset,
  sendPasswordChanged,
  sendWelcome,
  sendPaymentReceipt,
  sendPaymentFailed,
  sendSubscriptionActivated,
  sendSubscriptionRenewed,
  sendSubscriptionExpiringSoon,
  sendSubscriptionExpired,
  sendMeetingInvite,
  sendMeetingReminder,
  sendMeetingSummaryReady,
  sendMeetingSummaryFailed,
  sendMinutesWarning,
  sendAiLimitReached,
  sendCourseMilestone,
  sendCourseCompleted,
  sendCertificateIssued,
  sendGroupInvite,
  sendSecurityAlert,
  sendMaintenanceNotice,
  sendLegalUpdate,
  status,
  logs,
};