const mongoose = require('mongoose');

const embeddingSchema = new mongoose.Schema(
  {
    sourceType: { type: String, enum: ['paper', 'note'], required: true, index: true },
    sourceId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    chunkIndex: { type: Number, default: 0 },
    content: { type: String, required: true },
    vector: { type: [Number], default: [] },
    model: { type: String, default: '' },
  },
  { timestamps: true }
);

embeddingSchema.index({ sourceType: 1, sourceId: 1, chunkIndex: 1 }, { unique: true });

module.exports = mongoose.model('Embedding', embeddingSchema);