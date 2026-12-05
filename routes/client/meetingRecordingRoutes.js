const express = require('express');
const ctrl = require('../../controllers/client/meetingRecordingController');

const router = express.Router({ mergeParams: true });

router.get('/:id/recording-requests', ctrl.list);
router.post('/:id/recording-requests', ctrl.create);
router.patch('/:id/recording-requests/:requestId/approve', ctrl.approve);
router.patch('/:id/recording-requests/:requestId/deny', ctrl.deny);
router.post('/:id/record', ctrl.toggle);

module.exports = router;