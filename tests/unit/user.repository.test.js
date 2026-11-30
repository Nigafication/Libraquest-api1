jest.mock('../../src/models', () => ({
  User: {
    findOne: jest.fn(),
    findByPk: jest.fn(),
    findAll: jest.fn(),
    create: jest.fn(),
    scope: jest.fn(),
  },
}));

const { User } = require('../../src/models');
const repository = require('../../src/repositories/user.repository');

describe('user.repository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findBySchoolId', () => {
    test('finds a user by school ID', async () => {
      const user = { user_id: 1, school_id: 'SOR-0001' };
      User.findOne.mockResolvedValue(user);

      await expect(repository.findBySchoolId('SOR-0001')).resolves.toBe(user);

      expect(User.findOne).toHaveBeenCalledWith({
        where: { school_id: 'SOR-0001' },
      });
    });
  });

  describe('findByEmail', () => {
    test('finds a user by email', async () => {
      const user = { user_id: 1, email: 'user@example.com' };
      User.findOne.mockResolvedValue(user);

      await expect(
        repository.findByEmail('user@example.com')
      ).resolves.toBe(user);

      expect(User.findOne).toHaveBeenCalledWith({
        where: { email: 'user@example.com' },
      });
    });
  });

  describe('findForLogin', () => {
    test('uses the withPassword scope to find a user by school ID', async () => {
      const user = { user_id: 1, school_id: 'SOR-0001' };
      const scopedUser = { findOne: jest.fn().mockResolvedValue(user) };
      User.scope.mockReturnValue(scopedUser);

      await expect(
        repository.findForLogin('SOR-0001')
      ).resolves.toBe(user);

      expect(User.scope).toHaveBeenCalledWith('withPassword');
      expect(scopedUser.findOne).toHaveBeenCalledWith({
        where: { school_id: 'SOR-0001' },
      });
      expect(User.findOne).not.toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    test('finds a user by primary key', async () => {
      const user = { user_id: 1 };
      User.findByPk.mockResolvedValue(user);

      await expect(repository.findById(1)).resolves.toBe(user);

      expect(User.findByPk).toHaveBeenCalledWith(1);
    });
  });

  describe('findAll', () => {
    test('finds all users ordered by user ID ascending', async () => {
      const users = [{ user_id: 1 }, { user_id: 2 }];
      User.findAll.mockResolvedValue(users);

      await expect(repository.findAll()).resolves.toBe(users);

      expect(User.findAll).toHaveBeenCalledWith({
        order: [['user_id', 'ASC']],
      });
    });
  });

  describe('create', () => {
    test('creates a user with the supplied data', async () => {
      const data = {
        school_id: 'SOR-0001',
        email: 'user@example.com',
      };
      const created = { user_id: 1, ...data };
      User.create.mockResolvedValue(created);

      await expect(repository.create(data)).resolves.toBe(created);

      expect(User.create).toHaveBeenCalledWith(data);
    });
  });

  describe('update', () => {
    test('updates a user with the supplied changes', async () => {
      const changes = { email: 'updated@example.com' };
      const updated = { user_id: 1, ...changes };
      const user = {
        update: jest.fn().mockResolvedValue(updated),
      };

      await expect(repository.update(user, changes)).resolves.toBe(updated);

      expect(user.update).toHaveBeenCalledWith(changes);
    });
  });
});
