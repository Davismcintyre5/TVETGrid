const express = require('express');
const ctrl = require('../../controllers/admin/settingController');

const router = express.Router();

router.get('/', ctrl.get);
router.patch('/', ctrl.update);

module.exports = router;