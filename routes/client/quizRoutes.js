const express = require('express');
const ctrl = require('../../controllers/client/quizController');

const router = express.Router();

router.get('/', ctrl.list);
router.get('/:id', ctrl.detail);
router.post('/:id/submit', ctrl.submit);

module.exports = router;