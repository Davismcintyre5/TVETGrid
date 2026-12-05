const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

function verifyAccess(token) {
  return jwt.verify(token, env.jwt.secret);
}

function verifyRefresh(token) {
  return jwt.verify(token, env.jwt.refreshSecret);
}

function verifyEmailVerify(token) {
  return jwt.verify(token, env.jwt.emailVerifySecret);
}

function verifyPasswordReset(token) {
  return jwt.verify(token, env.jwt.passwordResetSecret);
}

module.exports = {
  verifyAccess,
  verifyRefresh,
  verifyEmailVerify,
  verifyPasswordReset,
};