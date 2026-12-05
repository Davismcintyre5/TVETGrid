const express = require('express');
const ctrl = require('../../controllers/client/messageController');

const router = express.Router();

router.get('/:groupId', ctrl.list);
router.post('/:groupId', ctrl.send);
router.delete('/:id', ctrl.remove);

module.exports = router;