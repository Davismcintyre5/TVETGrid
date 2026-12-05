const express = require('express');
const auth = require('../../middleware/client/auth');
const profileRoutes = require('./profileRoutes');
const groupRoutes = require('./groupRoutes');
const messageRoutes = require('./messageRoutes');
const meetingRoutes = require('./meetingRoutes');
const aiRoutes = require('./aiRoutes');
const quizRoutes = require('./quizRoutes');
const subscriptionRoutes = require('./subscriptionRoutes');

const router = express.Router();

router.use(auth);
router.use('/profile', profileRoutes);
router.use('/groups', groupRoutes);
router.use('/messages', messageRoutes);
router.use('/meetings', meetingRoutes);
router.use('/ai', aiRoutes);
router.use('/quizzes', quizRoutes);
router.use('/subscription', subscriptionRoutes);

module.exports = router;