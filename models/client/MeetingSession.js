const mongoose = require('mongoose');

const meetingSessionSchema = new mongoose.Schema(
  {
    meeting: { type: mongoose.Schema.Types.ObjectId, ref: 'Meeting', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    guest: { type: mongoose.Schema.Types.ObjectId, ref: 'GuestSession', default: null, index: true },
    identity: { type: String, required: true, index: true },
    displayName: { type: String, default: '' },
    joinedAt: { type: Date, default: Date.now },
    leftAt: { type: Date, default: null },
    durationSeconds: { type: Number, default: 0 },
  },
  { timestamps: true }
);

meetingSessionSchema.index({ meeting: 1, joinedAt: -1 });
meetingSessionSchema.index({ meeting: 1, user: 1, leftAt: 1 });

module.exports = mongoose.model('MeetingSession', meetingSessionSchema);