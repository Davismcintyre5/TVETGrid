const express = require('express');
const ctrl = require('../../controllers/admin/limitController');

const router = express.Router();

router.get('/', ctrl.list);
router.post('/', ctrl.upsert);
router.delete('/:id', ctrl.remove);
router.get('/plans', ctrl.planLimits);
router.patch('/plans/:id', ctrl.updatePlanLimits);

module.exports = router;