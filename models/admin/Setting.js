const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    app: {
      name: { type: String, default: '' },
      url: { type: String, default: '' },
      apiUrl: { type: String, default: '' },
      adminUrl: { type: String, default: '' },
      timezone: { type: String, default: 'Africa/Nairobi' },
      logoUrl: { type: String, default: '' },
    },
    support: {
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
      whatsapp: { type: String, default: '' },
      hours: { type: String, default: '' },
    },
    contact: {
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
      address: { type: String, default: '' },
      city: { type: String, default: '' },
      country: { type: String, default: '' },
    },
    admin: {
      email: { type: String, default: '' },
      name: { type: String, default: '' },
    },
    summary: {
      enabled: { type: Boolean, default: true },
      recordingEnabled: { type: Boolean, default: true },
      format: { type: String, enum: ['txt', 'pdf', 'both'], default: 'both' },
      keepTranscript: { type: Boolean, default: false },
      retentionDays: { type: Number, default: 90 },
      egressEnabled: { type: Boolean, default: true },
      egressBucket: { type: String, default: '' },
      egressRegion: { type: String, default: '' },
      egressAccessKey: { type: String, default: '' },
      egressSecretKey: { type: String, default: '' },
      egressEndpoint: { type: String, default: '' },
    },
    hdmSmartAssistant: {
      baseUrl: { type: String, default: '' },
      apiKey: { type: String, default: '' },
      sttEnabled: { type: Boolean, default: true },
      ttsEnabled: { type: Boolean, default: true },
      language: { type: String, default: 'en' },
      sttModel: { type: String, default: 'nova-2' },
      ttsVoice: { type: String, default: '' },
    },
    backup: {
      enabled: { type: Boolean, default: true },
      cron: { type: String, default: '0 2 * * *' },
      emailOnComplete: { type: Boolean, default: true },
      retentionDays: { type: Number, default: 30 },
      notifyEmails: { type: [String], default: [] },
    },
    maintenance: {
      mode: { type: Boolean, default: false },
      message: { type: String, default: '' },
    },
    invoice: {
      dueHours: { type: Number, default: 3 },
    },
  },
  { timestamps: true, strict: false }
);

module.exports = mongoose.model('Setting', settingSchema);