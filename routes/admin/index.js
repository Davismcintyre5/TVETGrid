const express = require('express');
const adminAuth = require('../../middleware/admin/auth');
const requireAdmin = require('../../middleware/admin/requireAdmin');
const auditLog = require('../../middleware/admin/auditLog');

const authRoutes = require('./authRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const userRoutes = require('./userRoutes');
const paperRoutes = require('./paperRoutes');
const noteRoutes = require('./noteRoutes');
const courseRoutes = require('./courseRoutes');
const limitRoutes = require('./limitRoutes');
const settingRoutes = require('./settingRoutes');
const reportRoutes = require('./reportRoutes');
const planRoutes = require('./planRoutes');
const paymentRoutes = require('./paymentRoutes');
const paymentMethodRoutes = require('./paymentMethodRoutes');
const healthRoutes = require('./healthRoutes');
const invoiceRoutes = require('./invoiceRoutes');
const legalRoutes = require('./legalRoutes');
const backupRoutes = require('./backupRoutes');

const router = express.Router();

router.use('/auth', authRoutes);

router.use(adminAuth);
router.use(requireAdmin);

router.use(auditLog('admin'));
router.use('/dashboard', dashboardRoutes);
router.use('/users', userRoutes);
router.use('/papers', paperRoutes);
router.use('/notes', noteRoutes);
router.use('/courses', courseRoutes);
router.use('/limits', limitRoutes);
router.use('/settings', settingRoutes);
router.use('/reports', reportRoutes);
router.use('/plans', planRoutes);
router.use('/payments', paymentRoutes);
router.use('/payment-methods', paymentMethodRoutes);
router.use('/health', healthRoutes);
router.use('/invoices', invoiceRoutes);
router.use('/legal', legalRoutes);
router.use('/backups', backupRoutes);

module.exports = router;