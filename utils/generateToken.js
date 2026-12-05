const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

function signAccess(payload) {
  return jwt.sign(payload, env.jwt.secret, { expiresIn: env.jwt.expiresIn });
}

function signRefresh(payload) {
  return jwt.sign(payload, env.jwt.refreshSecret, { expiresIn: env.jwt.refreshExpiresIn });
}

function signEmailVerify(payload) {
  return jwt.sign(payload, env.jwt.emailVerifySecret, { expiresIn: env.jwt.emailVerifyExpiresIn });
}

function signPasswordReset(payload) {
  return jwt.sign(payload, env.jwt.passwordResetSecret, { expiresIn: env.jwt.passwordResetExpiresIn });
}

function generateTokens(payload) {
  return {
    accessToken: signAccess(payload),
    refreshToken: signRefresh(payload),
  };
}

module.exports = {
  signAccess,
  signRefresh,
  signEmailVerify,
  signPasswordReset,
  generateTokens,
};