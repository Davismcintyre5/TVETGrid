const MeetingRecordingRequest = require('../../models/client/MeetingRecordingRequest');
const meetingControlService = require('../../services/meetingControlService');
const { getSummaryConfig } = require('../../config/summary');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const requests = await meetingControlService.listRecordingRequests(req.params.id);
  return res.status(200).json(ApiResponse.ok(requests, 'Recording requests'));
});

const create = asyncHandler(async (req, res) => {
  const cfg = await getSummaryConfig();
  if (!cfg.recordingEnabled) throw ApiError.forbidden('Recording is disabled');
  const request = await meetingControlService.createRecordingRequest({
    meetingId: req.params.id,
    userId: req.user.id,
    note: req.body?.note || '',
  });
  return res.status(201).json(ApiResponse.created(request, 'Recording requested'));
});

const approve = asyncHandler(async (req, res) => {
  const meeting = await meetingControlService.approveRecordingRequest({
    meetingId: req.params.id,
    requestId: req.params.requestId,
    hostId: req.user.id,
  });
  return res.status(200).json(ApiResponse.ok(meeting, 'Recording approved'));
});

const deny = asyncHandler(async (req, res) => {
  const request = await meetingControlService.denyRecordingRequest({
    meetingId: req.params.id,
    requestId: req.params.requestId,
    hostId: req.user.id,
  });
  return res.status(200).json(ApiResponse.ok(request, 'Recording denied'));
});

const toggle = asyncHandler(async (req, res) => {
  const cfg = await getSummaryConfig();
  if (!cfg.recordingEnabled && req.body?.enabled) throw ApiError.forbidden('Recording is disabled');
  const meeting = await meetingControlService.toggleRecording({
    meetingId: req.params.id,
    hostId: req.user.id,
    enabled: Boolean(req.body?.enabled),
  });
  return res.status(200).json(ApiResponse.ok(meeting, `Recording ${meeting.recordingAllowed ? 'on' : 'off'}`));
});

module.exports = { list, create, approve, deny, toggle };