const cron = require('node-cron');
const { env } = require('../config/env');
const Subscription = require('../models/client/Subscription');
const User = require('../models/client/User');
const { dispatchEmail } = require('../utils/dispatch');
const logger = require('../utils/logger');

let task = null;

async function expire() {
  const now = new Date();
  const due = await Subscription.find({
    status: 'active',
    expiresAt: { $ne: null, $lte: now },
  }).lean();

  for (const sub of due) {
    await Subscription.updateOne(
      { _id: sub._id },
      { $set: { status: 'expired', cancelledAt: now } }
    );
    const user = await User.findById(sub.user).lean();
    if (user) {
      await User.updateOne({ _id: user._id }, { $set: { plan: 'free', subscription: null } });
      dispatchEmail('subscriptionExpired', user.email, { name: user.name, plan: sub.plan });
    }
  }

  if (due.length) logger.info(`subscriptionJob: expired ${due.length}`);
  return due.length;
}

async function expiringSoon() {
  const now = new Date();
  const inDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const soon = await Subscription.find({
    status: 'active',
    expiresAt: { $gt: now, $lte: inDays },
  }).lean();

  for (const sub of soon) {
    const user = await User.findById(sub.user).lean();
    if (!user) continue;
    const days = Math.max(1, Math.ceil((new Date(sub.expiresAt) - now) / (24 * 60 * 60 * 1000)));
    dispatchEmail('subscriptionExpiringSoon', user.email, {
      name: user.name,
      plan: sub.plan,
      expiresAt: sub.expiresAt,
      days,
    });
  }

  return soon.length;
}

function start() {
  if (task) return;
  task = cron.schedule('0 * * * *', async () => {
    try {
      await expire();
      await expiringSoon();
    } catch (err) {
      logger.error(`subscriptionJob failed: ${err.message}`);
    }
  }, { timezone: env.app.timezone });
  logger.info('subscriptionJob scheduled (hourly)');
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

module.exports = { start, stop, refresh, expire, expiringSoon };