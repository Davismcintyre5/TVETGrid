const bcrypt = require('bcryptjs');

async function hashPassword(password, rounds = 12) {
  return bcrypt.hash(password, rounds);
}

module.exports = hashPassword;