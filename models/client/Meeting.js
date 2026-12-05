const mongoose = require('mongoose');

const meetingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    coHosts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'StudyGroup', default: null, index: true },
    room: { type: String, required: true, unique: true, index: true },
    scheduledAt: { type: Date, default: null, index: true },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
    status: { type: String, enum: ['scheduled', 'live', 'ended', 'cancelled'], default: 'scheduled', index: true },
    isGuestAllowed: { type: Boolean, default: true },
    recordingAllowed: { type: Boolean, default: false },
    masterMuted: { type: Boolean, default: false },
    summaryRequested: { type: Boolean, default: false },
    summaryStatus: { type: String, enum: ['none', 'processing', 'ready', 'failed'], default: 'none', index: true },
    summaryUrl: { type: String, default: '' },
    summaryPublicId: { type: String, default: '' },
    summaryFormat: { type: String, default: '' },
    transcriptUrl: { type: String, default: '' },
    durationMinutes: { type: Number, default: 0 },
    totalParticipantMinutes: { type: Number, default: 0 },
  },
  { timestamps: true }
);

meetingSchema.index({ host: 1, createdAt: -1 });
meetingSchema.index({ coHosts: 1 });

module.exports = mongoose.model('Meeting', meetingSchema);