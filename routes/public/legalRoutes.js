const express = require('express');
const ctrl = require('../../controllers/public/legalController');

const router = express.Router();

router.get('/', ctrl.list);
router.get('/:slug', ctrl.detail);

module.exports = router;