const express = require('express');
const authRoutes = require('./authRoutes');
const paperRoutes = require('./paperRoutes');
const noteRoutes = require('./noteRoutes');
const courseRoutes = require('./courseRoutes');
const legalRoutes = require('./legalRoutes');
const webhookRoutes = require('./webhookRoutes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/papers', paperRoutes);
router.use('/notes', noteRoutes);
router.use('/courses', courseRoutes);
router.use('/legal', legalRoutes);
router.use('/webhooks', webhookRoutes);

module.exports = router;