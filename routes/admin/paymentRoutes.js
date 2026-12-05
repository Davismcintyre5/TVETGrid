const express = require('express');
const ctrl = require('../../controllers/admin/paymentController');

const router = express.Router();

router.get('/', ctrl.list);
router.get('/stats', ctrl.stats);
router.get('/:id', ctrl.detail);
router.post('/:id/mark-paid', ctrl.markPaid);

module.exports = router;