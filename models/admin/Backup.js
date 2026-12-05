const mongoose = require('mongoose');

const backupSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    sizeBytes: { type: Number, default: 0 },
    status: { type: String, enum: ['running', 'success', 'failed'], default: 'running', index: true },
    startedAt: { type: Date, default: Date.now },
    finishedAt: { type: Date, default: null },
    durationMs: { type: Number, default: 0 },
    error: { type: String, default: '' },
    createdBy: { type: String, enum: ['scheduler', 'admin'], default: 'scheduler' },
    location: { type: String, default: '' },
    publicId: { type: String, default: '' },
    url: { type: String, default: '' },
    collections: { type: [String], default: [] },
    documents: { type: Number, default: 0 },
  },
  { timestamps: true }
);

backupSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Backup', backupSchema);