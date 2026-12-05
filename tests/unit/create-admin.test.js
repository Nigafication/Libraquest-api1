jest.mock('../../src/models', () => ({
  User: {
    findOrCreate: jest.fn(),
    findOne: jest.fn(),
  },
  sequelize: {
    close: jest.fn(),
  },
}));

jest.mock('../../src/security/password', () => ({
  hash: jest.fn(),
}));

const { User } = require('../../src/models');
const password = require('../../src/security/password');
const createAdmin = require('../../scripts/create-admin');

describe('Admin bootstrap', () => {
  const originalSchoolId = process.env.ADMIN_SCHOOL_ID;
  const originalPassword = process.env.ADMIN_PASSWORD;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.ADMIN_SCHOOL_ID = 'ADMIN-TEST-001';
    process.env.ADMIN_PASSWORD = 'StrongTestPassword123';
    password.hash.mockResolvedValue('mocked-hashed-password');
  });

  afterAll(() => {
    if (originalSchoolId === undefined) {
      delete process.env.ADMIN_SCHOOL_ID;
    } else {
      process.env.ADMIN_SCHOOL_ID = originalSchoolId;
    }

    if (originalPassword === undefined) {
      delete process.env.ADMIN_PASSWORD;
    } else {
      process.env.ADMIN_PASSWORD = originalPassword;
    }
  });

  test('skips creation when credentials are missing', async () => {
    delete process.env.ADMIN_SCHOOL_ID;

    await expect(createAdmin()).resolves.toBeUndefined();

    expect(User.findOrCreate).not.toHaveBeenCalled();
  });

    test("requires admin credentials in production", async () => {
      const originalNodeEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = "production";
      delete process.env.ADMIN_SCHOOL_ID;
      delete process.env.ADMIN_PASSWORD;

      try {
        await expect(createAdmin()).rejects.toThrow(
          "ADMIN_SCHOOL_ID and ADMIN_PASSWORD are required in production."
        );
        expect(User.findOrCreate).not.toHaveBeenCalled();
      } finally {
        if (originalNodeEnv === undefined) {
          delete process.env.NODE_ENV;
        } else {
          process.env.NODE_ENV = originalNodeEnv;
        }
      }
    });

  test('rejects an administrator password shorter than 12 characters', async () => {
    process.env.ADMIN_PASSWORD = 'short';

    await expect(createAdmin()).rejects.toThrow(
      'ADMIN_PASSWORD must be at least 12 characters long.'
    );

    expect(User.findOrCreate).not.toHaveBeenCalled();
  });

  test('creates a new administrator with a hashed password', async () => {
    User.findOrCreate.mockResolvedValue([{}, true]);

    await createAdmin();

    expect(password.hash).toHaveBeenCalledWith('StrongTestPassword123');
    expect(User.findOrCreate).toHaveBeenCalledWith({
      where: { school_id: 'ADMIN-TEST-001' },
      defaults: {
        full_name: 'Library Administrator',
        email: 'ADMIN-TEST-001@admin.invalid',
        role: 'ADMIN',
        password_hash: 'mocked-hashed-password',
      },
    });

    expect(User.findOne).not.toHaveBeenCalled();
  });

  test('accepts an existing administrator account', async () => {
    User.findOrCreate.mockResolvedValue([{}, false]);
    User.findOne.mockResolvedValue({ role: 'ADMIN' });

    await expect(createAdmin()).resolves.toBeUndefined();

    expect(User.findOne).toHaveBeenCalledWith({
      where: { school_id: 'ADMIN-TEST-001' },
    });
  });

  test('accepts an existing administrator with lowercase role', async () => {
    User.findOrCreate.mockResolvedValue([{}, false]);
    User.findOne.mockResolvedValue({ role: 'admin' });

    await expect(createAdmin()).resolves.toBeUndefined();
  });

  test('rejects an existing non-admin account', async () => {
    User.findOrCreate.mockResolvedValue([{}, false]);
    User.findOne.mockResolvedValue({ role: 'player' });

    await expect(createAdmin()).rejects.toThrow(
      'The configured ADMIN_SCHOOL_ID already belongs to a non-admin account.'
    );
  });
});
