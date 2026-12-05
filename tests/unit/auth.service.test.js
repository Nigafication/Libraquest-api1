jest.mock('../../src/repositories/user.repository', () => ({
  findForLogin: jest.fn(),
  findBySchoolId: jest.fn(),
  findByEmail: jest.fn(),
  create: jest.fn(),
}));

jest.mock('../../src/security/password', () => ({
  hash: jest.fn(),
  matches: jest.fn(),
}));

jest.mock('../../src/security/token', () => ({
  issue: jest.fn(),
}));

const userRepository = require('../../src/repositories/user.repository');
const password = require('../../src/security/password');
const token = require('../../src/security/token');
const env = require('../../src/config/env');
const authService = require('../../src/services/auth.service');

describe('Authentication service with mocked dependencies', () => {
  const account = {
    user_id: 42,
    school_id: '9999-8888',
    full_name: 'Jest Test Player',
    email: 'jest@example.com',
    role: 'player',
    password_hash: 'mocked-password-hash',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('successful login returns a token and public user information', async () => {
    userRepository.findForLogin.mockResolvedValue(account);
    password.matches.mockResolvedValue(true);
    token.issue.mockReturnValue('mocked-jwt-token');

    const result = await authService.login({
      school_id: account.school_id,
      password: 'TestPassword123',
    });

    expect(userRepository.findForLogin).toHaveBeenCalledWith(account.school_id);
    expect(password.matches).toHaveBeenCalledWith(
      'TestPassword123',
      account.password_hash
    );
    expect(token.issue).toHaveBeenCalledWith(account);

    expect(result).toEqual({
      token: 'mocked-jwt-token',
      token_type: 'Bearer',
      expires_in: env.jwt.expiresIn,
      user: {
        user_id: 42,
        school_id: '9999-8888',
        full_name: 'Jest Test Player',
        email: 'jest@example.com',
        role: 'PLAYER',
      },
    });

    expect(result.user).not.toHaveProperty('password_hash');
  });

  test('login rejects an incorrect password', async () => {
    userRepository.findForLogin.mockResolvedValue(account);
    password.matches.mockResolvedValue(false);

    await expect(
      authService.login({
        school_id: account.school_id,
        password: 'WrongPassword123',
      })
    ).rejects.toThrow('Invalid school ID or password.');

    expect(token.issue).not.toHaveBeenCalled();
  });

  test('login rejects an unknown account', async () => {
    userRepository.findForLogin.mockResolvedValue(null);
    password.matches.mockResolvedValue(false);

    await expect(
      authService.login({
        school_id: '0000-0000',
        password: 'TestPassword123',
      })
    ).rejects.toThrow('Invalid school ID or password.');

    expect(password.matches).toHaveBeenCalledWith(
      'TestPassword123',
      null
    );
    expect(token.issue).not.toHaveBeenCalled();
  });
});

describe('Authentication service registration', () => {
  const registrationData = {
    school_id: '1234-5678',
    full_name: 'Registration Test Player',
    email: 'registration@example.com',
    password: 'TestPassword123',
  };

  const createdAccount = {
    user_id: 99,
    ...registrationData,
    role: 'player',
    password_hash: 'hashed-password',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    userRepository.findBySchoolId.mockResolvedValue(null);
    userRepository.findByEmail.mockResolvedValue(null);
    password.hash.mockResolvedValue('hashed-password');
  });

  test('successfully registers a player and returns public information', async () => {
    userRepository.create.mockResolvedValue(createdAccount);

    const result = await authService.register(registrationData);

    expect(userRepository.findBySchoolId).toHaveBeenCalledWith(
      registrationData.school_id
    );
    expect(userRepository.findByEmail).toHaveBeenCalledWith(
      registrationData.email
    );
    expect(password.hash).toHaveBeenCalledWith(registrationData.password);
    expect(userRepository.create).toHaveBeenCalledWith({
      school_id: registrationData.school_id,
      full_name: registrationData.full_name,
      email: registrationData.email,
      password_hash: 'hashed-password',
      role: 'player',
    });
    expect(result.user).toEqual({
      user_id: 99,
      school_id: registrationData.school_id,
      full_name: registrationData.full_name,
      email: registrationData.email,
      role: 'PLAYER',
    });
    expect(result.user).not.toHaveProperty('password_hash');
  });

  test('rejects a school ID that is already registered', async () => {
    userRepository.findBySchoolId.mockResolvedValue({ user_id: 1 });

    await expect(
      authService.register(registrationData)
    ).rejects.toMatchObject({
      code: 'SCHOOL_ID_TAKEN',
      status: 409,
    });

    expect(userRepository.findByEmail).not.toHaveBeenCalled();
    expect(userRepository.create).not.toHaveBeenCalled();
  });

  test('rejects an email address that is already registered', async () => {
    userRepository.findByEmail.mockResolvedValue({ user_id: 2 });

    await expect(
      authService.register(registrationData)
    ).rejects.toMatchObject({
      code: 'EMAIL_TAKEN',
      status: 409,
    });

    expect(userRepository.create).not.toHaveBeenCalled();
  });

  test('handles a school ID duplicate caused by simultaneous registration', async () => {
    const error = new Error('Duplicate school ID');
    error.name = 'SequelizeUniqueConstraintError';
    error.fields = { school_id: registrationData.school_id };
    userRepository.create.mockRejectedValue(error);

    await expect(
      authService.register(registrationData)
    ).rejects.toMatchObject({
      code: 'SCHOOL_ID_TAKEN',
      status: 409,
    });
  });

  test('handles an email duplicate caused by simultaneous registration', async () => {
    const error = new Error('Duplicate email');
    error.name = 'SequelizeUniqueConstraintError';
    error.fields = { email: registrationData.email };
    userRepository.create.mockRejectedValue(error);

    await expect(
      authService.register(registrationData)
    ).rejects.toMatchObject({
      code: 'EMAIL_TAKEN',
      status: 409,
    });
  });

  test('rethrows an unrecognized unique constraint error', async () => {
    const error = new Error('Duplicate unknown field');
    error.name = 'SequelizeUniqueConstraintError';
    error.fields = { unknown_field: 'value' };
    userRepository.create.mockRejectedValue(error);

    await expect(
      authService.register(registrationData)
    ).rejects.toBe(error);
  });

  test('rethrows non-unique database errors unchanged', async () => {
    const error = new Error('Database unavailable');
    userRepository.create.mockRejectedValue(error);

    await expect(
      authService.register(registrationData)
    ).rejects.toBe(error);
  });
});

describe('Authentication service profile', () => {
  test('returns public user information from an account', () => {
    const account = {
      user_id: 42,
      school_id: '9999-8888',
      full_name: 'Profile Test Player',
      email: 'profile@example.com',
      role: 'player',
      password_hash: 'hidden-hash',
    };

    const result = authService.me(account);

    expect(result).toEqual({
      user: {
        user_id: 42,
        school_id: '9999-8888',
        full_name: 'Profile Test Player',
        email: 'profile@example.com',
        role: 'PLAYER',
      },
    });

    expect(result.user).not.toHaveProperty('password_hash');
  });
});

describe('Authentication service registration fallback', () => {
  test('rethrows a unique constraint error when fields are missing', async () => {
    const error = new Error('Duplicate value without field metadata');
    error.name = 'SequelizeUniqueConstraintError';
    userRepository.findBySchoolId.mockResolvedValue(null);
    userRepository.findByEmail.mockResolvedValue(null);
    password.hash.mockResolvedValue('hashed-password');
    userRepository.create.mockRejectedValue(error);

    await expect(
      authService.register({
        school_id: '5555-6666',
        full_name: 'Fallback Test Player',
        email: 'fallback@example.com',
        password: 'TestPassword123',
      })
    ).rejects.toBe(error);
  });
});
