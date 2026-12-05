const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null, index: true },
    action: { type: String, required: true, index: true },
    target: { type: String, default: null, index: true },
    method: { type: String },
    path: { type: String },
    statusCode: { type: Number },
    ip: { type: String },
    requestId: { type: String, index: true },
    durationMs: { type: Number },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);