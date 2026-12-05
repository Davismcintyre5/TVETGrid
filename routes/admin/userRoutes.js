const express = require('express');
const ctrl = require('../../controllers/admin/userController');

const router = express.Router();

router.get('/', ctrl.list);
router.get('/:id', ctrl.detail);
router.patch('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);
router.post('/:id/grant-plan', ctrl.grantPlan);

module.exports = router;