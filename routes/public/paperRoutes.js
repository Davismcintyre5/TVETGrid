const express = require('express');
const ctrl = require('../../controllers/public/paperController');

const router = express.Router();

router.get('/', ctrl.list);
router.get('/:slug', ctrl.detail);
router.get('/:slug/download', ctrl.download);

module.exports = router;