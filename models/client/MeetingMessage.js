const mongoose = require('mongoose');

const meetingMessageSchema = new mongoose.Schema(
  {
    meeting: { type: mongoose.Schema.Types.ObjectId, ref: 'Meeting', required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    body: { type: String, required: true, trim: true },
    editedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

meetingMessageSchema.index({ meeting: 1, createdAt: 1 });

module.exports = mongoose.model('MeetingMessage', meetingMessageSchema);