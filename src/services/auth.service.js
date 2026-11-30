const userRepository = require('../repositories/user.repository');
const password = require('../security/password');
const token = require('../security/token');
const env = require('../config/env');
const { conflict, unauthorized } = require('../errors/app-error');

function publicUser(account) {
  return {
    user_id: account.user_id,
    school_id: account.school_id,
    full_name: account.full_name,
    email: account.email,
    role: String(account.role).toUpperCase(),
  };
}

async function register(data) {
  const existingSchoolId = await userRepository.findBySchoolId(data.school_id);

  if (existingSchoolId) {
    throw conflict('SCHOOL_ID_TAKEN', 'This school ID is already registered.');
  }

  const existingEmail = await userRepository.findByEmail(data.email);

  if (existingEmail) {
    throw conflict('EMAIL_TAKEN', 'This email address is already registered.');
  }

  const passwordHash = await password.hash(data.password);

  let account;

  try {
    account = await userRepository.create({
      school_id: data.school_id,
      full_name: data.full_name,
      email: data.email,
      password_hash: passwordHash,
      role: 'player',
    });
  } catch (error) {
    // Handle duplicate values caused by simultaneous registration requests.
    if (error.name === 'SequelizeUniqueConstraintError') {
      const fields = Object.keys(error.fields || {});

      if (fields.includes('school_id')) {
        throw conflict('SCHOOL_ID_TAKEN', 'This school ID is already registered.');
      }

      if (fields.includes('email')) {
        throw conflict('EMAIL_TAKEN', 'This email address is already registered.');
      }
    }

    throw error;
  }

  return { user: publicUser(account) };
}

async function login(data) {
  const account = await userRepository.findForLogin(data.school_id);
  const passwordMatches = await password.matches(
    data.password,
    account && account.password_hash
  );

  if (!account || !passwordMatches) {
    throw unauthorized('Invalid school ID or password.', 'INVALID_CREDENTIALS');
  }

  return {
    token: token.issue(account),
    token_type: 'Bearer',
    expires_in: env.jwt.expiresIn,
    user: publicUser(account),
  };
}

function me(account) {
  return {
    user: publicUser(account),
  };
}

module.exports = {
  register,
  login,
  me,
};
