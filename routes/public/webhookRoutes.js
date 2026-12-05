const express = require('express');
const ctrl = require('../../controllers/public/webhookController');

const router = express.Router();

router.post('/livekit', ctrl.livekit);
router.post('/mpesa', ctrl.mpesa);
router.post('/hdmBridge', ctrl.hdmBridge);

module.exports = router;