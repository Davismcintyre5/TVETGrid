const express = require('express');
const ctrl = require('../../controllers/admin/invoiceController');

const router = express.Router();

router.get('/', ctrl.list);
router.get('/:id', ctrl.detail);
router.post('/', ctrl.create);
router.post('/:id/cancel', ctrl.cancel);

module.exports = router;