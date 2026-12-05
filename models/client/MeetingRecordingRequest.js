const mongoose = require('mongoose');

const meetingRecordingRequestSchema = new mongoose.Schema(
  {
    meeting: { type: mongoose.Schema.Types.ObjectId, ref: 'Meeting', required: true, index: true },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'denied', 'expired'],
      default: 'pending',
      index: true,
    },
    respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    respondedAt: { type: Date, default: null },
    note: { type: String, default: '' },
  },
  { timestamps: true }
);

meetingRecordingRequestSchema.index({ meeting: 1, requestedBy: 1, status: 1 });
meetingRecordingRequestSchema.index({ meeting: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('MeetingRecordingRequest', meetingRecordingRequestSchema);