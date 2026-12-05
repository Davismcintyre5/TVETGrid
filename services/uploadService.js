const cloudinary = require('cloudinary').v2;
const { configureCloudinary } = require('../config/cloudinary');
const { env } = require('../config/env');
const logger = require('../utils/logger');

function ensureInit() {
  configureCloudinary();
  return cloudinary;
}

function uploadBuffer(buffer, { folder, publicId, resourceType = 'auto', format } = {}) {
  ensureInit();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: folder || env.cloudinary.folder,
        public_id: publicId,
        resource_type: resourceType,
        format,
      },
      (err, result) => {
        if (err) return reject(err);
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

async function uploadPaper(buffer, { filename, courseId }) {
  const res = await uploadBuffer(buffer, {
    folder: `${env.cloudinary.folder}/papers`,
    publicId: filename,
    resourceType: 'raw',
    format: 'pdf',
  });
  logger.info(`Paper uploaded: ${res.public_id}`);
  return { url: res.secure_url, publicId: res.public_id, size: res.bytes, mimeType: 'application/pdf' };
}

async function uploadNote(buffer, { filename, courseId }) {
  const res = await uploadBuffer(buffer, {
    folder: `${env.cloudinary.folder}/notes`,
    publicId: filename,
    resourceType: 'raw',
    format: 'pdf',
  });
  logger.info(`Note uploaded: ${res.public_id}`);
  return { url: res.secure_url, publicId: res.public_id, size: res.bytes, mimeType: 'application/pdf' };
}

async function uploadSummary(buffer, { meetingId, format = 'txt' }) {
  const res = await uploadBuffer(buffer, {
    folder: `${env.cloudinary.folder}/summaries`,
    publicId: `meeting-${meetingId}-${Date.now()}`,
    resourceType: 'raw',
    format,
  });
  logger.info(`Summary uploaded: ${res.public_id}`);
  return { url: res.secure_url, publicId: res.public_id, size: res.bytes, mimeType: format };
}

async function uploadAvatar(buffer, { userId }) {
  const res = await uploadBuffer(buffer, {
    folder: `${env.cloudinary.folder}/avatars`,
    publicId: `user-${userId}`,
    resourceType: 'image',
  });
  return { url: res.secure_url, publicId: res.public_id };
}

async function uploadGroupImage(buffer, { groupId }) {
  const res = await uploadBuffer(buffer, {
    folder: `${env.cloudinary.folder}/groups`,
    publicId: `group-${groupId}`,
    resourceType: 'image',
  });
  return { url: res.secure_url, publicId: res.public_id };
}

async function destroy(publicId, resourceType = 'raw') {
  ensureInit();
  return cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
}

module.exports = {
  uploadBuffer,
  uploadPaper,
  uploadNote,
  uploadSummary,
  uploadAvatar,
  uploadGroupImage,
  destroy,
};