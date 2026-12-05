const express = require('express');
const ctrl = require('../../controllers/public/authController');
const { authLimiter } = require('../../middleware/global/rateLimiter');

const router = express.Router();

router.post('/signup', authLimiter, ctrl.signup);
router.post('/verify-email', authLimiter, ctrl.verifyEmail);
router.post('/resend-verification', authLimiter, ctrl.resendVerification);
router.post('/login', authLimiter, ctrl.login);
router.post('/refresh', authLimiter, ctrl.refresh);
router.post('/logout', ctrl.logout);
router.post('/forgot-password', authLimiter, ctrl.forgotPassword);
router.post('/reset-password', authLimiter, ctrl.resetPassword);

module.exports = router;