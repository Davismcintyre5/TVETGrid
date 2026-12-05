const express = require('express');
const ctrl = require('../../controllers/client/groupController');

const router = express.Router();

router.get('/', ctrl.list);
router.post('/', ctrl.create);
router.get('/:id', ctrl.detail);
router.patch('/:id', ctrl.update);
router.post('/:id/join', ctrl.join);
router.post('/:id/leave', ctrl.leave);
router.delete('/:id', ctrl.remove);

module.exports = router;