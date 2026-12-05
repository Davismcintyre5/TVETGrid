const User = require('../../models/client/User');
const Paper = require('../../models/client/Paper');
const Note = require('../../models/client/Note');
const StudyGroup = require('../../models/client/StudyGroup');
const Meeting = require('../../models/client/Meeting');
const Payment = require('../../models/admin/Payment');
const Report = require('../../models/admin/Report');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

const overview = asyncHandler(async (req, res) => {
  const since24 = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    users,
    usersNew,
    papers,
    notes,
    groups,
    meetings,
    meetingsLive,
    paymentsTotal,
    paymentsSum,
    reportsOpen,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ createdAt: { $gte: since24 } }),
    Paper.countDocuments({ published: true }),
    Note.countDocuments({ published: true }),
    StudyGroup.countDocuments({ active: true }),
    Meeting.countDocuments({}),
    Meeting.countDocuments({ status: 'live' }),
    Payment.countDocuments({ status: 'success', createdAt: { $gte: since30 } }),
    Payment.aggregate([
      { $match: { status: 'success', createdAt: { $gte: since30 } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Report.countDocuments({ status: 'open' }),
  ]);

  return res.status(200).json(ApiResponse.ok({
    users: { total: users, new24h: usersNew },
    content: { papers, notes },
    community: { groups, meetings, meetingsLive },
    billing: { payments30d: paymentsTotal, revenue30d: paymentsSum[0]?.total || 0, currency: 'KES' },
    moderation: { openReports: reportsOpen },
  }, 'Overview'));
});

const chart = asyncHandler(async (req, res) => {
  const days = Math.min(90, Math.max(7, parseInt(req.query.days, 10) || 30));
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [users, payments] = await Promise.all([
    User.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Payment.aggregate([
      { $match: { status: 'success', createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, total: { $sum: '$amount' } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  return res.status(200).json(ApiResponse.ok({ days, users, payments }, 'Chart'));
});

module.exports = { overview, chart };