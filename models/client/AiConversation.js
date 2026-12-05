const mongoose = require('mongoose');

const aiConversationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, default: 'New conversation' },
    contextType: { type: String, enum: ['none', 'paper', 'note', 'course'], default: 'none' },
    contextId: { type: mongoose.Schema.Types.ObjectId, default: null },
    lastMessageAt: { type: Date, default: Date.now, index: true },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

aiConversationSchema.index({ user: 1, lastMessageAt: -1 });

module.exports = mongoose.model('AiConversation', aiConversationSchema);