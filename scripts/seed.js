#!/usr/bin/env node
require('./dnsSet');
require('dotenv').config();

const mongoose = require('mongoose');
const Course = require('../models/client/Course');
const Plan = require('../models/admin/Plan');
const PaymentMethod = require('../models/admin/PaymentMethod');
const FeatureLimit = require('../models/admin/FeatureLimit');
const Setting = require('../models/admin/Setting');
const Legal = require('../models/admin/Legal');
const User = require('../models/client/User');
const Paper = require('../models/client/Paper');
const Note = require('../models/client/Note');
const slugify = require('../utils/slugify');

const COURSES = [
  { name: 'Information Communication Technology', code: 'ICT' },
  { name: 'Electrical and Electronics Engineering', code: 'EEE' },
  { name: 'Mechanical Engineering', code: 'MECH' },
  { name: 'Building and Construction', code: 'BC' },
  { name: 'Business Administration', code: 'BA' },
  { name: 'Agriculture', code: 'AGR' },
  { name: 'Automotive Engineering', code: 'AUTO' },
  { name: 'Fashion and Design', code: 'FASH' },
  { name: 'Hospitality and Tourism', code: 'HT' },
  { name: 'Nursing and Health Sciences', code: 'NURS' },
];

const PLANS = [
  { name: 'Free', slug: 'free', price: 0, currency: 'KES', interval: 'month', order: 0,
    description: 'Free forever. Daily limits apply.',
    features: { aiLimit: 100, minutesLimit: 120, hostsLimit: 3, summary: false, unlimited: false } },
  { name: 'Pro', slug: 'pro', price: 500, currency: 'KES', interval: 'month', order: 1,
    description: 'Unlimited AI, meetings, and summaries.',
    features: { aiLimit: -1, minutesLimit: -1, hostsLimit: -1, summary: true, unlimited: true } },
  { name: 'Pro Annual', slug: 'pro-annual', price: 5000, currency: 'KES', interval: 'year', order: 2,
    description: 'Pro, billed yearly. Two months free.',
    features: { aiLimit: -1, minutesLimit: -1, hostsLimit: -1, summary: true, unlimited: true } },
];

const PAYMENT_METHODS = [
  { code: 'mpesa_stk', label: 'M-Pesa STK Push', mode: 'auto', enabled: true, order: 0,
    config: { shortcode: '', name: 'TvetGrid' } },
  { code: 'mpesa_paybill', label: 'M-Pesa Paybill', mode: 'manual', enabled: false, order: 1,
    config: { paybillNumber: '', accountNumber: '{invoice_number}', name: 'TvetGrid' } },
  { code: 'mpesa_till', label: 'M-Pesa Buy Goods (Till)', mode: 'manual', enabled: false, order: 2,
    config: { tillNumber: '', name: 'TvetGrid' } },
  { code: 'mpesa_send', label: 'M-Pesa Send Money', mode: 'manual', enabled: false, order: 3,
    config: { phone: '', name: 'TvetGrid' } },
  { code: 'bank', label: 'Bank Transfer', mode: 'manual', enabled: false, order: 4,
    config: { bankName: '', accountName: '', accountNumber: '', branch: '', swift: '' } },
  { code: 'cash', label: 'Cash', mode: 'manual', enabled: false, order: 5, config: { name: 'TvetGrid' } },
];

const LIMITS = [
  { feature: 'ai', dailyLimit: 100, monthlyLimit: 0, enabled: true, warningRatio: 0.9 },
  { feature: 'minutes', dailyLimit: 120, monthlyLimit: 0, enabled: true, warningRatio: 0.9 },
  { feature: 'hosts', dailyLimit: 3, monthlyLimit: 0, enabled: true, warningRatio: 0.9 },
];

const LEGAL_DOCS = [
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    version: '1.0',
    published: true,
    body: 'We collect the minimum data required to operate TvetGrid: name, email, phone (optional), and usage counters. Meeting audio is processed for summaries but not stored as raw audio. We do not sell your data. You may request deletion of your account at any time.',
  },
  {
    slug: 'terms-of-service',
    title: 'Terms of Service',
    version: '1.0',
    published: true,
    body: 'These terms govern your use of TvetGrid. Content is provided as-is for educational purposes. Users must not abuse the platform, upload unlawful content, or attempt to disrupt service. Accounts may be suspended for violations.',
  },
  {
    slug: 'cookie-policy',
    title: 'Cookie Policy',
    version: '1.0',
    published: true,
    body: 'An httpOnly refresh cookie keeps you signed in securely. We do not use advertising or third-party tracking cookies. Clearing cookies in your browser will sign you out.',
  },
  {
    slug: 'content-guidelines',
    title: 'Content Guidelines',
    version: '1.0',
    published: true,
    body: 'Post only lawful, relevant content. Respect other users in groups and meetings. Harassment, spam, and abuse result in suspension. Report content that violates these rules.',
  },
];

async function seedCourses() {
  let created = 0;
  let present = 0;
  for (const c of COURSES) {
    const slug = slugify(c.name);
    const res = await Course.updateOne(
      { slug },
      { $setOnInsert: { name: c.name, slug, code: c.code, active: true } },
      { upsert: true }
    );
    if (res.upsertedCount) created += 1;
    else present += 1;
  }
  console.log(`Courses: ${created} created, ${present} present`);
}

async function seedPlans() {
  let created = 0;
  let present = 0;
  for (const p of PLANS) {
    const res = await Plan.updateOne(
      { name: p.name },
      { $setOnInsert: p },
      { upsert: true }
    );
    if (res.upsertedCount) created += 1;
    else present += 1;
  }
  console.log(`Plans: ${created} created, ${present} present`);
}

async function seedPaymentMethods() {
  let created = 0;
  let present = 0;
  for (const m of PAYMENT_METHODS) {
    const res = await PaymentMethod.updateOne(
      { code: m.code },
      { $setOnInsert: m },
      { upsert: true }
    );
    if (res.upsertedCount) created += 1;
    else present += 1;
  }
  console.log(`Payment methods: ${created} created, ${present} present`);
}

async function seedLimits() {
  let created = 0;
  let present = 0;
  for (const l of LIMITS) {
    const res = await FeatureLimit.updateOne(
      { feature: l.feature },
      { $setOnInsert: l },
      { upsert: true }
    );
    if (res.upsertedCount) created += 1;
    else present += 1;
  }
  console.log(`Feature limits: ${created} created, ${present} present`);
}

async function seedLegal() {
  let created = 0;
  let present = 0;
  for (const doc of LEGAL_DOCS) {
    const res = await Legal.updateOne(
      { slug: doc.slug },
      { $setOnInsert: doc },
      { upsert: true }
    );
    if (res.upsertedCount) created += 1;
    else present += 1;
  }
  console.log(`Legal docs: ${created} created, ${present} present`);
}

async function seedSettings() {
  const existing = await Setting.findOne();
  if (existing) {
    console.log('Settings: present');
    return;
  }
  await Setting.create({
    app: { name: 'TvetGrid', timezone: 'Africa/Nairobi' },
    summary: { enabled: true, format: 'both', keepTranscript: false, retentionDays: 90, egressEnabled: false },
    backup: { enabled: true, cron: '0 2 * * *', emailOnComplete: true, retentionDays: 30, notifyEmails: [] },
    invoice: { dueHours: 3 },
  });
  console.log('Settings: created');
}

async function seedDemo() {
  const demoEmail = 'demo.student@tvetgrid.app';
  let demo = await User.findOne({ email: demoEmail });
  if (!demo) {
    const course = await Course.findOne({ code: 'ICT' });
    demo = await User.create({
      name: 'Demo Student',
      email: demoEmail,
      phone: '254712345678',
      password: 'DemoPass1234',
      course: course ? course._id : null,
      role: 'student',
      emailVerified: true,
      active: true,
      plan: 'free',
    });
    console.log(`Demo user: created (${demoEmail} / DemoPass1234)`);
  } else {
    console.log('Demo user: present');
  }

  const course = await Course.findOne({ code: 'ICT' });
  if (course) {
    const paperCount = await Paper.countDocuments({ uploadedBy: null, course: course._id });
    if (paperCount === 0) {
      console.log('Demo papers: skipped (no file upload in seed)');
    }
  }
}

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected: ${mongoose.connection.host}\n`);

  await seedCourses();
  await seedPlans();
  await seedPaymentMethods();
  await seedLimits();
  await seedLegal();
  await seedSettings();

  if (process.argv.includes('--with-demo')) {
    await seedDemo();
  }

  console.log('\nSeed complete');
  await mongoose.connection.close();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});