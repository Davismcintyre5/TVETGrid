const express = require('express');
const ctrl = require('../../controllers/admin/authController');
const adminAuth = require('../../middleware/admin/auth');
const { authLimiter } = require('../../middleware/global/rateLimiter');

const router = express.Router();

router.post('/login', authLimiter, ctrl.login);
router.post('/refresh', authLimiter, ctrl.refresh);
router.get('/me', adminAuth, ctrl.me);
router.post('/logout', adminAuth, ctrl.logout);
router.post('/change-password', adminAuth, ctrl.changePassword);

module.exports = router;