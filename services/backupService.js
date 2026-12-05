const { mongoose } = require('../config/db');
const uploadService = require('./uploadService');
const Backup = require('../models/admin/Backup');
const { dispatchEmail, dispatchEmailToAdmins } = require('../utils/dispatch');
const { getSettings } = require('../utils/settingsLoader');
const logger = require('../utils/logger');

const EXCLUDE = new Set(['logs', 'auditlogs', 'backups']);

function shouldInclude(name) {
  if (!name) return false;
  if (EXCLUDE.has(name.toLowerCase())) return false;
  if (/log/i.test(name)) return false;
  return true;
}

const REPLACER = (key, value) => {
  if (value && typeof value === 'object') {
    if (value._bsontype === 'ObjectId') return { $oid: value.toString() };
    if (value._bsontype === 'Decimal128') return { $numberDecimal: value.toString() };
    if (value._bsontype === 'Long') return { $numberLong: value.toString() };
    if (value instanceof Date) return { $date: value.toISOString() };
  }
  return value;
};

const REVIVER = (key, value) => {
  if (value && typeof value === 'object') {
    if (typeof value.$oid === 'string') return new mongoose.Types.ObjectId(value.$oid);
    if (typeof value.$date === 'string') return new Date(value.$date);
    if (typeof value.$numberDecimal === 'string') return mongoose.Types.Decimal128.fromString(value.$numberDecimal);
    if (typeof value.$numberLong === 'string') return mongoose.Types.Long.fromString(value.$numberLong);
  }
  return value;
};

async function collectData() {
  const db = mongoose.connection.db;
  const all = await db.listCollections().toArray();
  const names = all.map((c) => c.name).filter(shouldInclude);
  const collections = {};
  let documents = 0;
  for (const name of names) {
    const docs = await db.collection(name).find({}).toArray();
    collections[name] = docs;
    documents += docs.length;
  }
  return { collections, names, documents };
}

async function runBackup({ createdBy = 'scheduler', notify = true } = {}) {
  const startedAt = new Date();
  const filename = `backup-${startedAt.toISOString().replace(/[:.]/g, '-')}.json`;
  const doc = await Backup.create({ filename, status: 'running', startedAt, createdBy });

  try {
    const { collections, names, documents } = await collectData();
    const payload = {
      meta: {
        app: 'TvetGrid',
        filename,
        createdAt: startedAt.toISOString(),
        collections: names,
        documents,
      },
      collections,
    };
    const buffer = Buffer.from(JSON.stringify(payload, REPLACER), 'utf8');

    const upload = await uploadService.uploadBuffer(buffer, {
      folder: `${process.env.CLOUDINARY_FOLDER || 'tvetgrid'}/backups`,
      publicId: filename.replace(/\.json$/, ''),
      resourceType: 'raw',
      format: 'json',
    });

    doc.status = 'success';
    doc.sizeBytes = buffer.length;
    doc.finishedAt = new Date();
    doc.durationMs = doc.finishedAt - doc.startedAt;
    doc.location = upload.url;
    doc.publicId = upload.public_id;
    doc.url = upload.url;
    doc.collections = names;
    doc.documents = documents;
    await doc.save();

    logger.info(`Backup success: ${filename} (${buffer.length} bytes, ${documents} docs)`);

    if (notify) {
      const data = {
        filename,
        sizeBytes: buffer.length,
        collections: names.length,
        documents,
        durationMs: doc.durationMs,
        url: upload.url,
      };
      dispatchEmailToAdmins('backupCompleted', data);
      try {
        const s = await getSettings();
        const extra = (s.backup && s.backup.notifyEmails) || [];
        for (const email of extra) dispatchEmail('backupCompleted', email, data);
      } catch (err) {
        logger.warn(`backup notify emails: ${err.message}`);
      }
    }

    return doc;
  } catch (err) {
    doc.status = 'failed';
    doc.error = err.message;
    doc.finishedAt = new Date();
    doc.durationMs = doc.finishedAt - doc.startedAt;
    await doc.save();
    logger.error(`Backup failed: ${err.message}`);
    if (notify) dispatchEmailToAdmins('backupFailed', { filename, error: err.message });
    throw err;
  }
}

async function listBackups({ page = 1, limit = 20 } = {}) {
  const skip = (Math.max(1, page) - 1) * limit;
  const [items, total] = await Promise.all([
    Backup.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Backup.countDocuments({}),
  ]);
  return { items, meta: { page, limit, total, pages: Math.ceil(total / limit) || 1 } };
}

async function getBackup(id) {
  return Backup.findById(id).lean();
}

async function downloadBackup(id) {
  const b = await Backup.findById(id).lean();
  if (!b) throw new Error('Backup not found');
  if (!b.url) throw new Error('Backup has no file URL');
  return b;
}

async function deleteBackup(id) {
  const b = await Backup.findById(id);
  if (!b) throw new Error('Backup not found');
  if (b.publicId) {
    try {
      await uploadService.destroy(b.publicId, 'raw');
    } catch (err) {
      logger.warn(`delete backup file failed: ${err.message}`);
    }
  }
  await b.deleteOne();
  logger.info(`Backup deleted: ${b.filename}`);
  return true;
}

async function emailBackup(id, { to }) {
  const b = await Backup.findById(id).lean();
  if (!b) throw new Error('Backup not found');
  if (!b.url) throw new Error('Backup has no file URL');
  dispatchEmail('backupLink', to, {
    filename: b.filename,
    url: b.url,
    sizeBytes: b.sizeBytes,
    documents: b.documents,
    collections: (b.collections || []).length,
  });
  return true;
}

async function uploadBackup(buffer, { filename } = {}) {
  const startedAt = new Date();
  const name = filename || `upload-${startedAt.toISOString().replace(/[:.]/g, '-')}.json`;
  let parsed;
  try {
    parsed = JSON.parse(buffer.toString('utf8'), REVIVER);
  } catch (err) {
    throw new Error(`Invalid JSON: ${err.message}`);
  }
  if (!parsed || !parsed.collections) throw new Error('Invalid backup format: missing collections');

  const upload = await uploadService.uploadBuffer(buffer, {
    folder: `${process.env.CLOUDINARY_FOLDER || 'tvetgrid'}/backups`,
    publicId: name.replace(/\.json$/, ''),
    resourceType: 'raw',
    format: 'json',
  });

  const names = Object.keys(parsed.collections);
  const documents = names.reduce((sum, n) => sum + (parsed.collections[n]?.length || 0), 0);

  const doc = await Backup.create({
    filename: name,
    sizeBytes: buffer.length,
    status: 'success',
    startedAt,
    finishedAt: new Date(),
    durationMs: Date.now() - startedAt.getTime(),
    createdBy: 'admin',
    location: upload.url,
    publicId: upload.public_id,
    url: upload.url,
    collections: names,
    documents,
  });

  logger.info(`Backup uploaded: ${name} (${documents} docs)`);
  return doc;
}

async function restoreBackup(id, { confirm }) {
  if (confirm !== 'RESTORE') throw new Error('Confirmation required: { confirm: "RESTORE" }');
  const b = await Backup.findById(id).lean();
  if (!b) throw new Error('Backup not found');
  if (!b.url) throw new Error('Backup has no file URL');

  const axios = require('axios');
  const res = await axios.get(b.url, { responseType: 'arraybuffer', timeout: 120000 });
  const parsed = JSON.parse(Buffer.from(res.data).toString('utf8'), REVIVER);
  if (!parsed || !parsed.collections) throw new Error('Invalid backup payload');

  const db = mongoose.connection.db;
  const restored = [];
  for (const [name, docs] of Object.entries(parsed.collections)) {
    if (!shouldInclude(name)) continue;
    await db.collection(name).deleteMany({});
    if (Array.isArray(docs) && docs.length) {
      await db.collection(name).insertMany(docs, { ordered: false });
    }
    restored.push({ collection: name, count: docs.length });
  }
  logger.info(`Backup restored: ${b.filename} (${restored.length} collections)`);
  return { filename: b.filename, restored };
}

async function pruneBackups() {
  const s = await getSettings();
  const days = Number((s.backup && s.backup.retentionDays) || 0);
  if (!days || days <= 0) return 0;
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const stale = await Backup.find({ createdAt: { $lt: cutoff } }).lean();
  let removed = 0;
  for (const b of stale) {
    if (b.publicId) {
      try { await uploadService.destroy(b.publicId, 'raw'); } catch {}
    }
    await Backup.deleteOne({ _id: b._id });
    removed += 1;
  }
  if (removed) logger.info(`pruneBackups: removed ${removed}`);
  return removed;
}

module.exports = {
  runBackup,
  listBackups,
  getBackup,
  downloadBackup,
  deleteBackup,
  emailBackup,
  uploadBackup,
  restoreBackup,
  pruneBackups,
  shouldInclude,
  REPLACER,
  REVIVER,
};