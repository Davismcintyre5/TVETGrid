const express = require('express');
const ctrl = require('../../controllers/admin/dashboardController');

const router = express.Router();

router.get('/overview', ctrl.overview);
router.get('/chart', ctrl.chart);

module.exports = router;