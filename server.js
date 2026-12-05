require('dotenv').config();

const http = require('http');
const express = require('express');
const compression = require('compression');
const cookieParser = require('cookie-parser');

const { env } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { getRedis, closeRedis } = require('./config/redis');
const { configureCloudinary } = require('./config/cloudinary');
const { initSocket } = require('./config/socket');
const keepAlive = require('./config/keepAlive');

const requestId = require('./middleware/global/requestId');
const requestLogger = require('./middleware/global/requestLogger');
const corsMiddleware = require('./middleware/global/cors');
const helmetMiddleware = require('./middleware/global/helmet');
const maintenance = require('./middleware/global/maintenance');
const { globalLimiter } = require('./middleware/global/rateLimiter');
const { errorHandler, notFound } = require('./middleware/global/errorHandler');

const routes = require('./routes');
const schedulers = require('./schedulers');
const logger = require('./utils/logger');

const app = express();
const server = http.createServer(app);

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(compression());

app.use('/api/public/webhooks/livekit', express.raw({ type: '*/*', limit: '2mb' }));

app.use(express.json({
  limit: '2mb',
  verify: (req, res, buf) => { req.rawBody = buf; },
}));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());
app.use(requestId);
app.use(requestLogger);
app.use(maintenance);
app.use(globalLimiter);

app.use('/uploads', express.static('uploads'));

function healthPayload() {
  return {
    success: true,
    status: 'ok',
    name: env.app.name,
    env: env.app.nodeEnv,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    services: { database: 'up', redis: env.redis.enabled ? 'up' : 'skip' },
  };
}

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    name: env.app.name,
    message: `${env.app.name} API`,
    version: '1.1',
    docs: `${env.app.apiUrl}/api`,
    health: `${env.app.apiUrl}/health`,
  });
});

app.get('/health', (req, res) => res.status(200).json(healthPayload()));
app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API gateway',
    version: '1.1',
    routes: ['/api/public', '/api/client', '/api/admin'],
  });
});
app.get('/api/public/health', (req, res) => res.status(200).json(healthPayload()));

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

let bootstrapped = false;

async function bootstrap() {
  if (bootstrapped) return;
  bootstrapped = true;
  try {
    await connectDB();
    configureCloudinary();

    if (env.redis.enabled) {
      const redis = getRedis();
      await redis.ping();
      logger.info('Redis ping ok');
    } else {
      logger.info('Redis disabled');
    }

    initSocket(server);
    schedulers.start();
    keepAlive.start();

    server.listen(env.app.port, () => {
      logger.info(`${env.app.name} listening on ${env.app.port} (${env.app.nodeEnv})`);
    });
  } catch (err) {
    bootstrapped = false;
    logger.error(`Bootstrap failed: ${err.message}`);
    process.exit(1);
  }
}

let shuttingDown = false;

async function shutdown(signal, code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('');
  console.log('  ─────────────────────────────────────────────');
  console.log(`  Shutting down (${signal})`);
  console.log('  ─────────────────────────────────────────────');

  try { schedulers.stop(); console.log('  ✔ schedulers stopped'); }
  catch (err) { console.log(`  ✖ schedulers: ${err.message}`); }

  try { keepAlive.stop(); console.log('  ✔ keep-alive stopped'); }
  catch (err) { console.log(`  ✖ keep-alive: ${err.message}`); }

  await new Promise((resolve) => {
    server.close(() => { console.log('  ✔ http server closed'); resolve(); });
    setTimeout(resolve, 5000);
  });

  try { await closeRedis(); console.log('  ✔ redis closed'); }
  catch (err) { console.log(`  ✖ redis: ${err.message}`); }

  try { await disconnectDB(); console.log('  ✔ mongodb disconnected'); }
  catch (err) { console.log(`  ✖ mongodb: ${err.message}`); }

  console.log('  ✔ bye');
  console.log('');
  process.exit(code);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => logger.error(`unhandledRejection: ${reason}`));
process.on('uncaughtException', (err) => {
  logger.error(`uncaughtException: ${err.message}`);
  shutdown('uncaughtException', 1);
});

bootstrap();

module.exports = { app, server };