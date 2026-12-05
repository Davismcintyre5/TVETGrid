const express = require('express');
const ctrl = require('../../controllers/client/meetingControlController');

const router = express.Router({ mergeParams: true });

router.post('/:id/master-mute', ctrl.masterMute);
router.patch('/:id/cohosts', ctrl.coHosts);
router.post('/:id/kick', ctrl.kick);
router.post('/:id/invite', ctrl.invite);
router.get('/:id/messages', ctrl.listMessages);
router.post('/:id/messages', ctrl.sendMessage);
router.post('/:id/reactions', ctrl.react);

module.exports = router;