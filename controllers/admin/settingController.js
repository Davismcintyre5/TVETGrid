const Setting = require('../../models/admin/Setting');
const settingsLoader = require('../../utils/settingsLoader');
const adminConfig = require('../../config/adminConfig');
const schedulers = require('../../schedulers');
const ApiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const asyncHandler = require('../../utils/asyncHandler');

async function getOrCreate() {
  let doc = await Setting.findOne();
  if (!doc) doc = await Setting.create({});
  return doc;
}

const get = asyncHandler(async (req, res) => {
  const doc = await getOrCreate();
  return res.status(200).json(ApiResponse.ok(doc, 'Settings'));
});

const update = asyncHandler(async (req, res) => {
  const patch = req.body || {};
  const allowed = ['app', 'support', 'contact', 'admin', 'summary', 'hdmSmartAssistant', 'backup', 'maintenance', 'invoice'];
  const filtered = {};
  for (const k of allowed) if (k in patch) filtered[k] = patch[k];

  const doc = await getOrCreate();
  Object.assign(doc, filtered);
  await doc.save();

  settingsLoader.invalidate();
  adminConfig.invalidate();
  try {
    schedulers.refresh();
  } catch (err) {
    // non-fatal
  }

  return res.status(200).json(ApiResponse.ok(doc, 'Settings updated'));
});

const getPublic = asyncHandler(async (req, res) => {
  const s = await settingsLoader.getSettings();
  return res.status(200).json(ApiResponse.ok({
    app: s.app,
    support: s.support,
    contact: s.contact,
  }, 'Public settings'));
});

module.exports = { get, update, getPublic };