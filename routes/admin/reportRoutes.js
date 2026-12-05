const express = require('express');
const ctrl = require('../../controllers/admin/reportController');

const router = express.Router();

router.get('/', ctrl.list);
router.get('/:id', ctrl.detail);
router.patch('/:id', ctrl.resolve);

module.exports = router;