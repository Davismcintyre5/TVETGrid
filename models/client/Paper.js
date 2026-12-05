const mongoose = require('mongoose');

const paperSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    year: { type: Number, default: null, index: true },
    term: { type: String, default: '' },
    fileUrl: { type: String, required: true },
    filePublicId: { type: String, default: '' },
    fileSizeBytes: { type: Number, default: 0 },
    mimeType: { type: String, default: 'application/pdf' },
    downloads: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    tags: { type: [String], default: [] },
    published: { type: Boolean, default: true, index: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  },
  { timestamps: true }
);

paperSchema.index({ title: 'text', tags: 'text' });

module.exports = mongoose.model('Paper', paperSchema);