const Subscription = require('../../models/client/Subscription');
const Payment = require('../../models/admin/Payment');
const Invoice = require('../../models/admin/Invoice');
const Plan = require('../../models/admin/Plan');
const planService = require('../../services/planService');
const invoiceService = require('../../services/invoiceService');
const mpesaService = require('../../services/mpesaService');
const paymentInstructionsService = require('../../services/paymentInstructionsService');
const { getUsage } = require('../../middleware/client/checkLimit');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

const plans = asyncHandler(async (req, res) => {
  const list = await planService.list({ activeOnly: true });
  return res.status(200).json(ApiResponse.ok(list, 'Plans'));
});

const mine = asyncHandler(async (req, res) => {
  const sub = await Subscription.findOne({ user: req.user.id }).sort({ createdAt: -1 }).lean();
  return res.status(200).json(ApiResponse.ok(sub, 'Subscription'));
});

const usage = asyncHandler(async (req, res) => {
  const features = (await planService.resolveFeatures(req.user.plan || 'free')) || {
    aiLimit: 100, minutesLimit: 120, hostsLimit: 3, summary: false, unlimited: false,
  };
  const [aiUsed, minutesUsed, hostsUsed] = await Promise.all([
    getUsage(req.user.id, 'ai'),
    getUsage(req.user.id, 'meeting'),
    getUsage(req.user.id, 'hosts'),
  ]);
  return res.status(200).json(ApiResponse.ok({
    plan: req.user.plan || 'free',
    unlimited: !!features.unlimited,
    ai: { used: aiUsed, limit: features.aiLimit },
    minutes: { used: minutesUsed, limit: features.minutesLimit },
    hosts: { used: hostsUsed, limit: features.hostsLimit },
    summary: !!features.summary,
  }, 'Usage'));
});

const initiate = asyncHandler(async (req, res) => {
  const { planName } = req.body;
  if (!planName) throw ApiError.badRequest('planName required');
  const plan = await Plan.findOne({ name: planName, active: true }).lean();
  if (!plan) throw ApiError.notFound('Plan not found');

  const user = req.user;
  const { invoice } = await invoiceService.generateInvoice({
    userId: req.user.id,
    user: { name: user.name, email: user.email, phone: user.phone },
    planDoc: plan,
    type: 'registration',
  });

  const payment = await Payment.create({
    user: req.user.id,
    invoice: invoice._id,
    amount: invoice.total,
    currency: invoice.currency,
    method: 'mpesa',
    status: 'pending',
    reference: invoice.invoiceNumber,
    phone: user.phone || '',
  });

  if (!user.phone) {
    return res.status(200).json(ApiResponse.ok({
      invoice, payment, instructions: invoice.paymentInstructions, needPhone: true,
    }, 'Invoice created; add phone to pay'));
  }

  const stk = await mpesaService.initiateSTKPush({
    phone: user.phone,
    amount: invoice.total,
    accountReference: invoice.invoiceNumber,
    description: `TvetGrid ${plan.name}`,
  });

  if (!stk.success) {
    return res.status(400).json({ success: false, error: 'STK failed', detail: stk.error, invoice });
  }

  payment.merchantRequestId = stk.merchantRequestId;
  payment.checkoutRequestId = stk.checkoutRequestId;
  await payment.save();

  return res.status(200).json(ApiResponse.ok({ invoice, payment, stk }, 'STK sent'));
});

const payments = asyncHandler(async (req, res) => {
  const list = await Payment.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(50).lean();
  return res.status(200).json(ApiResponse.ok(list, 'Payments'));
});

const invoices = asyncHandler(async (req, res) => {
  const list = await Invoice.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(50).lean();
  return res.status(200).json(ApiResponse.ok(list, 'Invoices'));
});

const paymentMethods = asyncHandler(async (req, res) => {
  const list = await paymentInstructionsService.getPublicPaymentMethodsWithInstructions({
    amount: 0, currency: 'KES', invoiceNumber: '-',
  });
  return res.status(200).json(ApiResponse.ok(list, 'Payment methods'));
});

module.exports = { plans, mine, usage, initiate, payments, invoices, paymentMethods };