const mongoose = require('mongoose');

const aiMessageSchema = new mongoose.Schema(
  {
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'AiConversation', required: true, index: true },
    role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
    content: { type: String, required: true },
    tokens: { type: Number, default: 0 },
    model: { type: String, default: '' },
    sources: { type: [{ label: String, url: String }], default: [] },
  },
  { timestamps: true }
);

aiMessageSchema.index({ conversation: 1, createdAt: 1 });

module.exports = mongoose.model('AiMessage', aiMessageSchema);