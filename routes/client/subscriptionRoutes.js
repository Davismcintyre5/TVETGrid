const express = require('express');
const ctrl = require('../../controllers/client/subscriptionController');

const router = express.Router();

router.get('/plans', ctrl.plans);
router.get('/mine', ctrl.mine);
router.get('/usage', ctrl.usage);
router.get('/payments', ctrl.payments);
router.get('/invoices', ctrl.invoices);
router.get('/methods', ctrl.paymentMethods);
router.post('/initiate', ctrl.initiate);

module.exports = router;