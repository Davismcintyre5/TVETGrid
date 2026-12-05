const { getTemplateVars } = require('../utils/settingsLoader');

function substitute(str, vars) {
  if (typeof str !== 'string') return str;
  return str.replace(/\{\{(\w+)\}\}/g, (m, k) =>
    Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m
  );
}

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function layout({ title, preheader = '', content, vars }) {
  const v = vars || {};
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="x-apple-disable-message-reformatting" />
<title>${esc(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2937;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f8;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.06);">
<tr>
<td style="background:#0f172a;padding:20px 28px;">
<table role="presentation" width="100%"><tr>
<td style="color:#ffffff;font-size:18px;font-weight:700;letter-spacing:0.3px;">
  ${
    v.logoUrl
      ? `<img src="${esc(v.logoUrl)}" alt="${esc(v.appName || 'TvetGrid')}" height="28" style="display:block;height:28px;border:0;outline:none;text-decoration:none;" />`
      : esc(v.appName || 'TvetGrid')
  }
</td>
<td align="right"><a href="${esc(v.appUrl || '#')}" style="color:#93c5fd;font-size:12px;text-decoration:none;">Open app</a></td>
</tr></table>
</td>
</tr>
<tr><td style="padding:32px 28px 8px;">
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#0f172a;">${esc(title)}</h1>
<div style="font-size:15px;line-height:1.6;color:#374151;">${content}</div>
</td></tr>
<tr><td style="padding:20px 28px 32px;">
<hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;" />
<p style="margin:0 0 6px;font-size:12px;color:#6b7280;">Need help? Contact <a href="mailto:${esc(v.supportEmail || '')}" style="color:#2563eb;text-decoration:none;">${esc(v.supportEmail || 'support')}</a>${v.supportPhone ? ' · ' + esc(v.supportPhone) : ''}.</p>
<p style="margin:0;font-size:12px;color:#9ca3af;">© ${esc(v.year || new Date().getFullYear())} ${esc(v.appName || 'TvetGrid')}. All rights reserved.</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function button(label, url, color = '#2563eb') {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:20px 0;"><tr><td style="border-radius:8px;background:${color};">
<a href="${esc(url)}" style="display:inline-block;padding:12px 22px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">${esc(label)}</a>
</td></tr></table>`;
}

function p(text) {
  return `<p style="margin:0 0 14px;">${text}</p>`;
}

function small(text) {
  return `<p style="margin:0 0 14px;font-size:13px;color:#6b7280;">${text}</p>`;
}

function code(text) {
  return `<div style="margin:16px 0;padding:14px 18px;background:#f3f4f6;border-radius:8px;font-family:Menlo,Consolas,monospace;font-size:20px;letter-spacing:4px;text-align:center;color:#0f172a;">${esc(text)}</div>`;
}

function list(items) {
  return `<ul style="margin:0 0 14px;padding-left:20px;">${items
    .map((i) => `<li style="margin:0 0 6px;">${i}</li>`)
    .join('')}</ul>`;
}

function card(rows) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">${rows
    .map(
      (r) =>
        `<tr><td style="padding:10px 14px;background:#f9fafb;font-size:13px;color:#6b7280;width:45%;">${esc(
          r[0]
        )}</td><td style="padding:10px 14px;font-size:13px;color:#111827;font-weight:600;">${esc(
          r[1]
        )}</td></tr>`
    )
    .join('')}</table>`;
}

function textFallback(title, lines = []) {
  return [title, '', ...lines].join('\n');
}

function emailVerification({ name, verifyUrl, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: 'Verify your email address',
    html: layout({
      title: 'Verify your email',
      preheader: 'Confirm your email to activate your account.',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p('Thanks for signing up. Confirm your email address to activate your account.') +
        button('Verify email', verifyUrl) +
        small(`Or paste this link in your browser:<br/><span style="word-break:break-all;">${esc(verifyUrl)}</span>`) +
        small('This link expires in 24 hours. If you did not sign up, ignore this email.'),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Verify your email', [
      `Hi ${name || 'there'},`,
      'Confirm your email to activate your account:',
      verifyUrl,
      'Expires in 24 hours.',
    ]),
  };
}

function passwordReset({ name, resetUrl, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: 'Reset your password',
    html: layout({
      title: 'Reset your password',
      preheader: 'Use the link below to set a new password.',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p('We received a request to reset your password. Click the button below to choose a new one.') +
        button('Reset password', resetUrl, '#dc2626') +
        small(`Or paste this link in your browser:<br/><span style="word-break:break-all;">${esc(resetUrl)}</span>`) +
        small('This link expires in 1 hour. If you did not request this, ignore this email.'),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Reset your password', [
      `Hi ${name || 'there'},`,
      'Reset link:',
      resetUrl,
      'Expires in 1 hour.',
    ]),
  };
}

function passwordChanged({ name, at, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: 'Your password was changed',
    html: layout({
      title: 'Password changed',
      preheader: 'Your account password was updated.',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p('Your password was successfully changed.') +
        card([['When', at || new Date().toISOString()]]) +
        small("If this wasn't you, reset your password immediately and contact support."),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Password changed', [`Hi ${name || 'there'},`, 'Your password was changed.', at || '']),
  };
}

function welcome({ name, appUrl, appName, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: `Welcome to ${appName || 'TvetGrid'}`,
    html: layout({
      title: 'Welcome aboard',
      preheader: 'Your account is ready.',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p('Your account is ready. Browse free papers and notes, join study groups, host meetings, and ask the AI assistant anything.') +
        button('Open dashboard', appUrl) +
        list([
          '<strong>Free forever:</strong> browse, search, preview, download papers and notes.',
          '<strong>Study groups:</strong> chat in real time with classmates.',
          '<strong>AI assistant:</strong> metered daily — upgrade for unlimited.',
        ]),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback(`Welcome to ${appName || 'TvetGrid'}`, [`Hi ${name || 'there'},`, 'Your account is ready.', appUrl]),
  };
}

function paymentReceipt({ name, invoiceNumber, amount, currency, method, receipt, paidAt, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: `Payment receipt ${invoiceNumber || ''}`.trim(),
    html: layout({
      title: 'Payment received',
      preheader: `Your payment of ${currency} ${amount} was received.`,
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p('Thank you — your payment has been received and your subscription is active.') +
        card([
          ['Invoice', invoiceNumber || '—'],
          ['Amount', `${currency || 'KES'} ${amount}`],
          ['Method', method || 'M-Pesa'],
          ['Receipt', receipt || '—'],
          ['Paid at', paidAt || new Date().toISOString()],
        ]) +
        button('View invoice', `${appUrl || ''}/subscription`),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback(`Payment receipt ${invoiceNumber || ''}`, [
      `Hi ${name || 'there'},`,
      `Amount: ${currency || 'KES'} ${amount}`,
      `Method: ${method || 'M-Pesa'}`,
      `Receipt: ${receipt || '—'}`,
    ]),
  };
}

function paymentFailed({ name, invoiceNumber, amount, currency, reason, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: 'Payment could not be completed',
    html: layout({
      title: 'Payment failed',
      preheader: 'We could not complete your payment.',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p('Your recent payment attempt did not go through. No money has been deducted.') +
        card([
          ['Invoice', invoiceNumber || '—'],
          ['Amount', `${currency || 'KES'} ${amount}`],
          ['Reason', reason || 'Unknown'],
        ]) +
        button('Try again', `${appUrl || ''}/subscription`, '#dc2626'),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Payment failed', [
      `Hi ${name || 'there'},`,
      `Invoice: ${invoiceNumber || '—'}`,
      `Reason: ${reason || 'Unknown'}`,
    ]),
  };
}

function subscriptionActivated({ name, plan, interval, amount, currency, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: 'Your subscription is active',
    html: layout({
      title: 'Subscription active',
      preheader: `You are now on the ${plan} plan.`,
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(`Your <strong>${esc(plan)}</strong> subscription is now active. Daily limits are lifted.`) +
        card([
          ['Plan', plan],
          ['Billing', interval || 'Monthly'],
          ['Amount', `${currency || 'KES'} ${amount}`],
        ]) +
        button('Manage subscription', `${appUrl || ''}/subscription`),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Subscription active', [`Plan: ${plan}`, `Amount: ${currency || 'KES'} ${amount}`]),
  };
}

function subscriptionRenewed({ name, plan, nextBillingAt, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: 'Subscription renewed',
    html: layout({
      title: 'Subscription renewed',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(`Your <strong>${esc(plan)}</strong> subscription has been renewed.`) +
        card([['Next billing', nextBillingAt || '—']]),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Subscription renewed', [`Plan: ${plan}`, `Next billing: ${nextBillingAt || '—'}`]),
  };
}

function subscriptionExpiringSoon({ name, plan, expiresAt, days, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: `Your ${plan} plan expires in ${days} day(s)`,
    html: layout({
      title: 'Subscription expiring soon',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(`Your <strong>${esc(plan)}</strong> plan expires on <strong>${esc(expiresAt)}</strong>. Renew to keep unlimited access.`) +
        button('Renew now', `${appUrl || ''}/subscription`, '#059669'),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Subscription expiring soon', [`Plan: ${plan}`, `Expires: ${expiresAt}`]),
  };
}

function subscriptionExpired({ name, plan, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: 'Your subscription has expired',
    html: layout({
      title: 'Subscription expired',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(`Your <strong>${esc(plan)}</strong> subscription has expired. You are now on the free plan with daily limits.`) +
        button('Upgrade again', `${appUrl || ''}/subscription`),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Subscription expired', [`Plan: ${plan}`, 'You are now on the free plan.']),
  };
}

function meetingInvite({ name, host, title, when, joinUrl, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: `Meeting invite: ${title}`,
    html: layout({
      title: 'You are invited',
      preheader: `${host} invited you to ${title}.`,
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(`<strong>${esc(host)}</strong> invited you to a meeting.`) +
        card([
          ['Title', title],
          ['When', when],
        ]) +
        button('Join meeting', joinUrl) +
        small('You can join as a guest — no account required.'),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Meeting invite', [`${host} invited you to ${title}`, `When: ${when}`, joinUrl]),
  };
}

function meetingReminder({ name, title, minutes, joinUrl, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: `Starting in ${minutes} minutes: ${title}`,
    html: layout({
      title: `Starting in ${minutes} minutes`,
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(`Your meeting <strong>${esc(title)}</strong> starts in ${minutes} minutes.`) +
        button('Join now', joinUrl),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback(`Starting in ${minutes} minutes`, [title, joinUrl]),
  };
}

function meetingSummaryReady({ name, title, summaryUrl, format, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: `Summary ready: ${title}`,
    html: layout({
      title: 'Your meeting summary is ready',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(`The summary for <strong>${esc(title)}</strong> is ready to view and download.`) +
        card([['Format', format || 'txt / pdf']]) +
        button('View summary', summaryUrl),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Summary ready', [title, summaryUrl]),
  };
}

function meetingSummaryFailed({ name, title, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: `Summary failed: ${title}`,
    html: layout({
      title: 'Summary could not be generated',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(`We could not generate a summary for <strong>${esc(title)}</strong>. Our team has been notified.`) +
        small('You can retry from the meeting page.'),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Summary failed', [title]),
  };
}

function minutesWarning({ name, used, limit, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: 'You are near your meeting minutes limit',
    html: layout({
      title: 'Meeting minutes running low',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(`You have used <strong>${used}</strong> of <strong>${limit}</strong> minutes today.`) +
        button('Upgrade for unlimited', `${appUrl || ''}/subscription`),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Minutes warning', [`Used ${used} of ${limit} minutes today.`]),
  };
}

function aiLimitReached({ name, limit, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: 'Daily AI limit reached',
    html: layout({
      title: 'You have hit your daily AI limit',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(`You have used all <strong>${limit}</strong> AI queries for today. Your limit resets at midnight (Africa/Nairobi).`) +
        button('Upgrade for unlimited', `${appUrl || ''}/subscription`),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Daily AI limit reached', [`Limit: ${limit} queries/day.`]),
  };
}

function courseMilestone({ name, course, percent, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: `You are ${percent}% through ${course}`,
    html: layout({
      title: `${percent}% complete`,
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(`Great progress — you are <strong>${percent}%</strong> through <strong>${esc(course)}</strong>.`) +
        button('Continue learning', `${appUrl || ''}/courses`),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback(`${percent}% through ${course}`, ['Keep going!']),
  };
}

function courseCompleted({ name, course, certificateUrl, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: `Course completed: ${course}`,
    html: layout({
      title: 'Course completed',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(`Congratulations — you completed <strong>${esc(course)}</strong>.`) +
        (certificateUrl ? button('Download certificate', certificateUrl, '#059669') : ''),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback(`Course completed: ${course}`, certificateUrl ? [certificateUrl] : []),
  };
}

function certificateIssued({ name, course, certificateUrl, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: `Certificate issued: ${course}`,
    html: layout({
      title: 'Your certificate is ready',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(`Your certificate for <strong>${esc(course)}</strong> is ready to download.`) +
        button('Download certificate', certificateUrl, '#059669'),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Certificate ready', [course, certificateUrl]),
  };
}

function groupInvite({ name, group, inviter, joinUrl, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: `Invitation to join ${group}`,
    html: layout({
      title: 'Study group invite',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(`<strong>${esc(inviter)}</strong> invited you to join <strong>${esc(group)}</strong>.`) +
        button('Join group', joinUrl),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Study group invite', [group, joinUrl]),
  };
}

function securityAlert({ name, event, ip, at, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: 'New sign-in to your account',
    html: layout({
      title: 'New sign-in detected',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p('A new sign-in was detected on your account.') +
        card([
          ['Event', event],
          ['IP', ip],
          ['When', at],
        ]) +
        small("If this wasn't you, reset your password immediately."),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('New sign-in', [event, ip, at]),
  };
}

function maintenanceNotice({ name, message, until, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: 'Scheduled maintenance',
    html: layout({
      title: 'Scheduled maintenance',
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(esc(message || 'We will be performing scheduled maintenance.')) +
        (until ? card([['Expected back', until]]) : ''),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Scheduled maintenance', [message || '']),
  };
}

function legalUpdate({ name, title, summary, url, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: `Update: ${title}`,
    html: layout({
      title: title,
      content:
        p(`Hi ${esc(name || 'there')},`) +
        p(esc(summary || 'We have updated our legal terms. Please review the changes.')) +
        button('Read update', url),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback(title, [summary || '', url]),
  };
}

function backupCompleted({ filename, sizeBytes, collections, documents, durationMs, url, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: `Backup completed: ${filename}`,
    html: layout({
      title: 'Backup completed',
      content:
        p('A new database backup has been created.') +
        card([
          ['File', filename],
          ['Size', `${Math.round((sizeBytes || 0) / 1024)} KB`],
          ['Collections', String(collections ?? '—')],
          ['Documents', String(documents ?? '—')],
          ['Duration', `${durationMs || 0} ms`],
        ]) +
        (url ? button('Download backup', url) : ''),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Backup completed', [filename, url || '']),
  };
}

function backupFailed({ filename, error, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: `Backup failed: ${filename}`,
    html: layout({
      title: 'Backup failed',
      content:
        p(`The scheduled backup <strong>${esc(filename)}</strong> failed.`) +
        card([['Error', error || 'Unknown']]) +
        button('Open admin', `${appUrl || ''}`.replace(/\/$/, '') + '/backups', '#dc2626'),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Backup failed', [filename, error || '']),
  };
}

function backupLink({ filename, url, sizeBytes, documents, collections, appName, appUrl, logoUrl, supportEmail, supportPhone, year }) {
  return {
    subject: `Backup file: ${filename}`,
    html: layout({
      title: 'Your backup file',
      content:
        p('Here is the requested backup file.') +
        card([
          ['File', filename],
          ['Size', `${Math.round((sizeBytes || 0) / 1024)} KB`],
          ['Collections', String(collections ?? '—')],
          ['Documents', String(documents ?? '—')],
        ]) +
        button('Download', url),
      vars: { appName, appUrl, logoUrl, supportEmail, supportPhone, year },
    }),
    text: textFallback('Backup file', [filename, url]),
  };
}

const templates = {
  emailVerification,
  passwordReset,
  passwordChanged,
  welcome,
  paymentReceipt,
  paymentFailed,
  subscriptionActivated,
  subscriptionRenewed,
  subscriptionExpiringSoon,
  subscriptionExpired,
  meetingInvite,
  meetingReminder,
  meetingSummaryReady,
  meetingSummaryFailed,
  minutesWarning,
  aiLimitReached,
  courseMilestone,
  courseCompleted,
  certificateIssued,
  groupInvite,
  securityAlert,
  maintenanceNotice,
  legalUpdate,
  backupCompleted,
  backupFailed,
  backupLink,
};

async function render(templateName, data = {}) {
  const builder = templates[templateName];
  if (!builder) throw new Error(`Unknown email template: ${templateName}`);
  const vars = await getTemplateVars();
  const out = builder({ ...vars, ...data });
  return {
    subject: substitute(out.subject, vars),
    html: substitute(out.html, vars),
    text: substitute(out.text, vars),
  };
}

module.exports = {
  substitute,
  esc,
  layout,
  button,
  p,
  small,
  code,
  list,
  card,
  textFallback,
  emailVerification,
  passwordReset,
  passwordChanged,
  welcome,
  paymentReceipt,
  paymentFailed,
  subscriptionActivated,
  subscriptionRenewed,
  subscriptionExpiringSoon,
  subscriptionExpired,
  meetingInvite,
  meetingReminder,
  meetingSummaryReady,
  meetingSummaryFailed,
  minutesWarning,
  aiLimitReached,
  courseMilestone,
  courseCompleted,
  certificateIssued,
  groupInvite,
  securityAlert,
  maintenanceNotice,
  legalUpdate,
  backupCompleted,
  backupFailed,
  backupLink,
  render,
};