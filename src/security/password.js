// Password hashing and comparison using bcryptjs.
const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

// A hash of a random string. Comparing against it when an account
// does not exist helps prevent school ID enumeration by timing.
const DUMMY_HASH = '$2b$10$F/qGgCZ0gIwKAW3bR53guuEIoMnSpsKq6VUuy8Pbrzi2PXgXxSyvS';

function hash(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

async function matches(password, passwordHash) {
  const ok = await bcrypt.compare(password, passwordHash || DUMMY_HASH);
  return Boolean(passwordHash) && ok;
}

module.exports = { hash, matches };
