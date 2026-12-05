const express = require('express');
const ctrl = require('../../controllers/admin/healthController');

const router = express.Router();

router.get('/', ctrl.details);
router.get('/ping', ctrl.ping);

module.exports = router;
