const cors = require('cors');
const { env } = require('../../config/env');

const options = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (env.cors.origins.includes(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-Requested-With'],
  exposedHeaders: ['X-Request-Id'],
  maxAge: 86400,
};

module.exports = cors(options);