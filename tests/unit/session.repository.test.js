jest.mock('../../src/models', () => ({
  GameSession: {
    findOne: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn(),
  },
}));

const { GameSession } = require('../../src/models');
const repository = require('../../src/repositories/session.repository');

describe('session.repository', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('findByCode', () => {
    test('finds a session using its join code', async () => {
      const session = { session_id: 100, join_code: 'ABC123' };
      GameSession.findOne.mockResolvedValue(session);

      await expect(repository.findByCode('ABC123')).resolves.toBe(session);

      expect(GameSession.findOne).toHaveBeenCalledWith({
        where: { join_code: 'ABC123' },
      });
    });

    test('passes additional query options', async () => {
      const options = {
        transaction: { id: 'tx-1' },
        lock: true,
      };
      GameSession.findOne.mockResolvedValue(null);

      await expect(
        repository.findByCode('ABC123', options)
      ).resolves.toBeNull();

      expect(GameSession.findOne).toHaveBeenCalledWith({
        where: { join_code: 'ABC123' },
        ...options,
      });
    });

    test('allows supplied options to override the default query', async () => {
      const options = {
        where: { status: 'LOBBY' },
      };
      GameSession.findOne.mockResolvedValue(null);

      await repository.findByCode('ABC123', options);

      expect(GameSession.findOne).toHaveBeenCalledWith({
        where: { status: 'LOBBY' },
      });
    });
  });

  describe('findById', () => {
    test('finds a session by primary key', async () => {
      const session = { session_id: 100 };
      GameSession.findByPk.mockResolvedValue(session);

      await expect(repository.findById(100)).resolves.toBe(session);

      expect(GameSession.findByPk).toHaveBeenCalledWith(100);
    });

    test('returns null when the session does not exist', async () => {
      GameSession.findByPk.mockResolvedValue(null);

      await expect(repository.findById(999)).resolves.toBeNull();
    });
  });

  describe('create', () => {
    test('creates a session with the supplied data', async () => {
      const data = {
        join_code: 'ABC123',
        status: 'LOBBY',
        max_players: 4,
      };
      const created = { session_id: 100, ...data };
      GameSession.create.mockResolvedValue(created);

      await expect(repository.create(data)).resolves.toBe(created);

      expect(GameSession.create).toHaveBeenCalledWith(data);
    });
  });

  describe('update', () => {
    test('updates a session with the supplied changes', async () => {
      const changes = { status: 'RUNNING' };
      const updated = { session_id: 100, ...changes };
      const session = {
        update: jest.fn().mockResolvedValue(updated),
      };

      await expect(
        repository.update(session, changes)
      ).resolves.toBe(updated);

      expect(session.update).toHaveBeenCalledWith(changes);
    });
  });
});
