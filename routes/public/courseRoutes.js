const express = require('express');
const ctrl = require('../../controllers/public/courseController');

const router = express.Router();

router.get('/', ctrl.list);
router.get('/:slug', ctrl.detail);

module.exports = router;