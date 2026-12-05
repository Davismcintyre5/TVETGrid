const ApiError = require('../../utils/apiError');
const logger = require('../../utils/logger');
const { env } = require('../../config/env');

function notFound(req, res) {
  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
    code: 'NOT_FOUND',
    requestId: req.id,
  });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || [];
  let code = err.code || (status >= 500 ? 'INTERNAL' : 'ERROR');

  if (err.name === 'ValidationError') {
    status = 400;
    code = 'VALIDATION';
    errors = Object.values(err.errors || {}).map((e) => e.message);
    message = 'Validation failed';
  } else if (err.name === 'CastError') {
    status = 400;
    code = 'CAST';
    message = `Invalid ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    code = 'DUPLICATE';
    message = `Duplicate key: ${Object.keys(err.keyValue || {}).join(', ')}`;
  } else if (err.name === 'JsonWebTokenError') {
    status = 401;
    code = 'JWT_INVALID';
    message = 'Invalid token';
  } else if (err.name === 'TokenExpiredError') {
    status = 401;
    code = 'JWT_EXPIRED';
    message = 'Token expired';
  }

  const payload = {
    success: false,
    error: status >= 500 && env.app.nodeEnv === 'production' ? 'Internal server error' : message,
    code,
    requestId: req.id,
  };
  if (errors.length) payload.errors = errors;
  if (env.app.nodeEnv !== 'production' && err.stack) payload.stack = err.stack;

  if (status >= 500) logger.error(`${req.method} ${req.originalUrl} ${status} ${message}`);
  else logger.warn(`${req.method} ${req.originalUrl} ${status} ${message}`);

  res.status(status).json(payload);
}

module.exports = { errorHandler, notFound, ApiError };