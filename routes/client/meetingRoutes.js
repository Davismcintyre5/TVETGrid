const express = require('express');
const ctrl = require('../../controllers/client/meetingController');
const meetingRecordingRoutes = require('./meetingRecordingRoutes');
const meetingControlRoutes = require('./meetingControlRoutes');
const { checkLimit } = require('../../middleware/client/checkLimit');
const planService = require('../../services/planService');

const router = express.Router();

const hostsLimitResolver = async (req) => {
  const features = await planService.resolveFeatures(req.user?.plan || 'free');
  return features ? features.hostsLimit : 3;
};

router.get('/', ctrl.list);
router.get('/by-room/:room', ctrl.byRoom);
router.post('/', checkLimit('hosts', { limitResolver: hostsLimitResolver }), ctrl.create);
router.get('/:id', ctrl.detail);
router.post('/:id/start', ctrl.start);
router.post('/:id/end', ctrl.end);
router.post('/:id/join', ctrl.join);
router.post('/:id/summary', ctrl.requestSummary);
router.get('/:id/summary', ctrl.summary);
router.delete('/:id', ctrl.remove);

router.use('/', meetingRecordingRoutes);
router.use('/', meetingControlRoutes);

module.exports = router;