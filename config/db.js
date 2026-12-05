const mongoose = require('mongoose');
const { env } = require('./env');
const logger = require('../utils/logger');

let connected = false;

async function connectDB() {
  if (connected) return mongoose.connection;
  if (!env.db.uri) throw new Error('MONGODB_URI is not set');
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.db.uri, {
    autoIndex: env.app.nodeEnv !== 'production',
    serverSelectionTimeoutMS: 15000,
  });
  connected = true;
  logger.info(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  mongoose.connection.on('disconnected', () => {
    connected = false;
    logger.warn('MongoDB disconnected');
  });
  mongoose.connection.on('reconnected', () => {
    connected = true;
    logger.info('MongoDB reconnected');
  });
  mongoose.connection.on('error', (err) => logger.error(`MongoDB error: ${err.message}`));
  return mongoose.connection;
}

async function disconnectDB() {
  if (!connected) return;
  await mongoose.disconnect();
  connected = false;
}

function dbState() {
  const map = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  return map[mongoose.connection.readyState] || 'unknown';
}

module.exports = { connectDB, disconnectDB, dbState, mongoose };