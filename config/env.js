require('dotenv').config();

const bool = (v, d = false) => {
  if (v === undefined || v === null || v === '') return d;
  return ['true', '1', 'yes', 'on'].includes(String(v).toLowerCase());
};

const num = (v, d) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};

const env = {
  app: {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: num(process.env.PORT, 5000),
    name: process.env.APP_NAME || 'TvetGrid',
    apiUrl: process.env.API_URL || 'http://localhost:5000',
    appUrl: process.env.APP_URL || 'http://localhost:3000',
    adminUrl: process.env.ADMIN_URL || 'http://localhost:3001',
    timezone: process.env.TIMEZONE || 'Africa/Nairobi',
    logoUrl: process.env.APP_LOGO_URL || '',
  },
  db: {
    uri: process.env.MONGODB_URI || '',
  },
  redis: {
    enabled: bool(process.env.REDIS_ENABLED, false),
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  jwt: {
    secret: process.env.JWT_SECRET || '',
    refreshSecret: process.env.JWT_REFRESH_SECRET || '',
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    emailVerifySecret: process.env.EMAIL_VERIFY_SECRET || '',
    passwordResetSecret: process.env.PASSWORD_RESET_SECRET || '',
    emailVerifyExpiresIn: process.env.EMAIL_VERIFY_EXPIRES_IN || '24h',
    passwordResetExpiresIn: process.env.PASSWORD_RESET_EXPIRES_IN || '1h',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'tvetgrid',
  },
  hdmBridge: {
    apiKey: process.env.HDM_API_KEY || '',
    apiUrl: process.env.HDM_API_URL || 'https://bridgeapi.hdm.co.ke/api',
    fromEmail: process.env.HDM_FROM_EMAIL || '',
    fromName: process.env.HDM_FROM_NAME || '',
    smsSender: process.env.HDM_SMS_SENDER || 'HDM BRIDGE',
    smsEnabled: bool(process.env.HDM_SMS_ENABLED, true),
  },
  hdmai: {
    apiUrl: process.env.HDMAI_API_URL || 'https://hdmaiserver.pxxl.click/api/v1',
    apiKey: process.env.HDMAI_API_KEY || '',
    model: process.env.HDMAI_MODEL || 'HDM Nova',
    embeddingModel: process.env.HDMAI_EMBEDDING_MODEL || '',
    maxTokens: num(process.env.HDMAI_MAX_TOKENS, 2048),
    temperature: num(process.env.HDMAI_TEMPERATURE, 0.7),
  },
  hdmSmartAssistant: {
    baseUrl: process.env.HDM_SA_BASE_URL || 'https://assistant.hdm.co.ke/api',
    apiKey: process.env.HDM_SA_API_KEY || '',
    sttEnabled: bool(process.env.HDM_SA_STT_ENABLED, true),
    ttsEnabled: bool(process.env.HDM_SA_TTS_ENABLED, true),
    language: process.env.HDM_SA_LANGUAGE || 'en',
    sttModel: process.env.HDM_SA_STT_MODEL || 'nova-2',
    ttsVoice: process.env.HDM_SA_TTS_VOICE || 'default',
  },
  livekit: {
    url: process.env.LIVEKIT_URL || '',
    apiKey: process.env.LIVEKIT_API_KEY || '',
    apiSecret: process.env.LIVEKIT_API_SECRET || '',
    webhookSecret: process.env.LIVEKIT_WEBHOOK_SECRET || '',
    tokenTtl: num(process.env.LIVEKIT_TOKEN_TTL, 3600),
  },
  summary: {
    enabled: bool(process.env.SUMMARY_ENABLED, true),
    recordingEnabled: bool(process.env.SUMMARY_RECORDING_ENABLED, true),
    format: process.env.SUMMARY_FORMAT || 'both',
    keepTranscript: bool(process.env.SUMMARY_KEEP_TRANSCRIPT, false),
    retentionDays: num(process.env.SUMMARY_RETENTION_DAYS, 90),
    egressEnabled: bool(process.env.LIVEKIT_EGRESS_ENABLED, true),
    egressBucket: process.env.LIVEKIT_EGRESS_BUCKET || '',
    egressRegion: process.env.LIVEKIT_EGRESS_REGION || '',
    egressAccessKey: process.env.LIVEKIT_EGRESS_ACCESS_KEY || '',
    egressSecretKey: process.env.LIVEKIT_EGRESS_SECRET_KEY || '',
    egressEndpoint: process.env.LIVEKIT_EGRESS_ENDPOINT || '',
  },
  mpesa: {
    baseUrl: process.env.MPESA_BASE_URL || 'https://api.safaricom.co.ke',
    env: process.env.MPESA_ENV || 'production',
    consumerKey: process.env.MPESA_CONSUMER_KEY || '',
    consumerSecret: process.env.MPESA_CONSUMER_SECRET || '',
    passkey: process.env.MPESA_PASSKEY || '',
    shortcode: process.env.MPESA_SHORTCODE || '',
    tillNumber: process.env.MPESA_TILL_NUMBER || '',
    callbackUrl: process.env.MPESA_CALLBACK_URL || '',
    timeoutUrl: process.env.MPESA_TIMEOUT_URL || '',
    transactionType: process.env.MPESA_TRANSACTION_TYPE || 'CustomerPayBillOnline',
  },
  rateLimit: {
    windowMs: num(process.env.RATE_LIMIT_WINDOW_MS, 900000),
    max: num(process.env.RATE_LIMIT_MAX, 100),
    aiMax: num(process.env.AI_RATE_LIMIT_MAX, 10),
    authMax: num(process.env.AUTH_RATE_LIMIT_MAX, 5),
  },
  upload: {
    maxFileSizeMb: num(process.env.MAX_FILE_SIZE_MB, 20),
    allowedFileTypes: (process.env.ALLOWED_FILE_TYPES || 'pdf,doc,docx,ppt,pptx,jpg,jpeg,png')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  },
  cors: {
    origins: (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:3001')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  },
  maintenance: {
    mode: bool(process.env.MAINTENANCE_MODE, false),
    message: process.env.MAINTENANCE_MESSAGE || 'We are performing scheduled maintenance. Please check back soon.',
  },
  logging: {
    level: process.env.LOG_LEVEL || 'debug',
    dir: process.env.LOG_DIR || 'logs',
  },
  backup: {
    enabled: bool(process.env.BACKUP_ENABLED, true),
    cron: process.env.BACKUP_CRON || '0 2 * * *',
    dir: process.env.BACKUP_DIR || 'backups',
  },
  keepAlive: {
    enabled: bool(process.env.KEEPALIVE_ENABLED, true),
    verbose: bool(process.env.KEEPALIVE_VERBOSE, false),
  },
};

if (!env.jwt.secret) throw new Error('JWT_SECRET is not set');
if (!env.jwt.refreshSecret) throw new Error('JWT_REFRESH_SECRET is not set');

module.exports = { env, bool, num };