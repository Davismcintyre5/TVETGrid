const Invoice = require('../models/admin/Invoice');
const Setting = require('../models/admin/Setting');
const paymentInstructionsService = require('./paymentInstructionsService');
const planService = require('./planService');
const logger = require('../utils/logger');

function intervalLabel(interval) {
  if (interval === 'once' || interval === 'one_time') return 'One-time';
  if (interval === 'year' || interval === 'yearly') return 'Annual';
  return 'Monthly';
}

function generateInvoiceNumber() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `INV-${ymd}-${rand}`;
}

async function createInvoiceWithRetry(data, attempts = 5) {
  for (let i = 0; i < attempts; i++) {
    try {
      return await Invoice.create({
        ...data,
        invoiceNumber: data.invoiceNumber || generateInvoiceNumber(),
      });
    } catch (err) {
      if (err.code !== 11000) throw err;
      logger.warn(`Invoice number collision, attempt ${i + 1}`);
    }
  }
  throw new Error('Could not generate a unique invoice number');
}

async function generateInvoice({ userId, user, plan, planPrice, planInterval, planDoc = null, type = 'registration' }) {
  if (!userId || !user) throw new Error('userId and user required');

  const settings = await Setting.findOne().lean();
  const dueHours = settings?.invoice?.dueHours || 3;

  const planName = plan || 'Basic';
  let price = Number(planPrice || 0);
  let interval = planInterval || 'one_time';

  if (planDoc) {
    price = Number(planDoc.price ?? price);
    interval = planDoc.interval || interval;
  } else if (!planPrice || !planInterval) {
    const fetched = await planService.getByName(planName);
    if (fetched) {
      price = Number(fetched.price ?? price);
      interval = fetched.interval || interval;
    }
  }

  const issuedAt = new Date();
  const dueDate = new Date(issuedAt.getTime() + dueHours * 60 * 60 * 1000);
  const invoiceNumber = generateInvoiceNumber();

  const items = [{
    name: `TvetGrid ${planName} Plan`,
    description: intervalLabel(interval),
    qty: 1,
    unitPrice: price,
    subtotal: price,
  }];

  const total = price;
  const currency = 'KES';

  const instructions = await paymentInstructionsService.getPaymentInstructions({
    amount: total,
    currency,
    invoiceNumber,
  });

  const invoice = await createInvoiceWithRetry({
    invoiceNumber,
    user: userId,
    plan: planName,
    planInterval: interval,
    type,
    items,
    subtotal: total,
    discount: 0,
    tax: 0,
    total,
    amountPaid: 0,
    amountDue: total,
    currency,
    customerSnapshot: { name: user.name, email: user.email, phone: user.phone || '' },
    status: 'sent',
    dueDate,
    issuedAt,
    sentAt: issuedAt,
    notes: `${type === 'registration' ? 'Registration' : type === 'renewal' ? 'Renewal' : 'Upgrade'} invoice. Payment due within ${dueHours} hours.`,
    paymentInstructions: instructions,
  });

  logger.info(`Invoice created: ${invoice.invoiceNumber} for user ${userId}`);
  return { invoice, instructions };
}

module.exports = { generateInvoice, createInvoiceWithRetry, generateInvoiceNumber, intervalLabel };