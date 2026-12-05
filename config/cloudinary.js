const cloudinary = require('cloudinary').v2;
const { env } = require('./env');
const logger = require('../utils/logger');

let configured = false;

function configureCloudinary() {
  if (configured) return cloudinary;
  if (!env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
    logger.warn('Cloudinary credentials missing; uploads will fail');
    return cloudinary;
  }
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
  configured = true;
  logger.info('Cloudinary configured');
  return cloudinary;
}

function cloudinaryStatus() {
  const ok = Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);
  return {
    status: ok ? 'configured' : 'missing',
    cloud: env.cloudinary.cloudName || null,
    folder: env.cloudinary.folder,
    apiKeySet: Boolean(env.cloudinary.apiKey),
    sdk: cloudinary.v2 ? 'v2' : 'unknown',
  };
}

module.exports = { configureCloudinary, cloudinary, cloudinaryStatus };