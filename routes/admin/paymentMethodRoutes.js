const express = require('express');
const ctrl = require('../../controllers/admin/paymentMethodController');

const router = express.Router();

router.get('/', ctrl.list);
router.patch('/:id', ctrl.update);

module.exports = router;
