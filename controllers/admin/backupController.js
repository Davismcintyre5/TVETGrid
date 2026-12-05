const backupService = require('../../services/backupService');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const { items, meta } = await backupService.listBackups({ page, limit });
  return res.status(200).json(ApiResponse.ok(items, 'Backups', meta));
});

const detail = asyncHandler(async (req, res) => {
  const b = await backupService.getBackup(req.params.id);
  if (!b) throw ApiError.notFound('Backup not found');
  return res.status(200).json(ApiResponse.ok(b, 'Backup'));
});

const create = asyncHandler(async (req, res) => {
  const b = await backupService.runBackup({ createdBy: 'admin', notify: true });
  return res.status(201).json(ApiResponse.created(b, 'Backup created'));
});

const download = asyncHandler(async (req, res) => {
  const b = await backupService.downloadBackup(req.params.id);
  return res.status(200).json(ApiResponse.ok({ url: b.url, filename: b.filename }, 'Download URL'));
});

const email = asyncHandler(async (req, res) => {
  const { to } = req.body;
  if (!to) throw ApiError.badRequest('to required');
  await backupService.emailBackup(req.params.id, { to });
  return res.status(200).json(ApiResponse.ok(null, 'Email queued'));
});

const remove = asyncHandler(async (req, res) => {
  await backupService.deleteBackup(req.params.id);
  return res.status(200).json(ApiResponse.ok(null, 'Backup deleted'));
});

const upload = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('file required');
  const b = await backupService.uploadBackup(req.file.buffer, { filename: req.file.originalname });
  return res.status(201).json(ApiResponse.created(b, 'Backup uploaded'));
});

const restore = asyncHandler(async (req, res) => {
  const { confirm } = req.body;
  const result = await backupService.restoreBackup(req.params.id, { confirm });
  return res.status(200).json(ApiResponse.ok(result, 'Restore complete'));
});

module.exports = { list, detail, create, download, email, remove, upload, restore };