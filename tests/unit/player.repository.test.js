jest.mock('../../src/models', () => ({
  Player: {
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    findAll: jest.fn(),
  },
  GameSession: {},
}));

const { Player, GameSession } = require('../../src/models');
const { Op } = require('sequelize');
const repository = require('../../src/repositories/player.repository');

describe('player.repository', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('findSeat', () => {
    test('finds a player by session and user ID', async () => {
      const player = { player_id: 1, session_id: 100, user_id: 12 };
      Player.findOne.mockResolvedValue(player);

      await expect(repository.findSeat(100, 12)).resolves.toBe(player);

      expect(Player.findOne).toHaveBeenCalledWith({
        where: { session_id: 100, user_id: 12 },
      });
    });

    test('passes supplied options to the query', async () => {
      const options = {
        transaction: { id: 'tx-1' },
        lock: true,
        where: { user_id: 99 },
      };
      Player.findOne.mockResolvedValue(null);

      await expect(repository.findSeat(100, 12, options)).resolves.toBeNull();

      expect(Player.findOne).toHaveBeenCalledWith({
        where: { user_id: 99 },
        transaction: options.transaction,
        lock: true,
      });
    });
  });

  describe('findRunningSeatElsewhere', () => {
    test('finds a player in another running session', async () => {
      const player = { player_id: 2, user_id: 12 };
      Player.findOne.mockResolvedValue(player);

      await expect(
        repository.findRunningSeatElsewhere(12, 100)
      ).resolves.toBe(player);

      expect(Player.findOne).toHaveBeenCalledWith({
        where: { user_id: 12 },
        include: [{
          model: GameSession,
          where: {
            status: 'RUNNING',
            session_id: { [Op.ne]: 100 },
          },
          attributes: [],
        }],
      });
    });

    test('returns null when no other running seat exists', async () => {
      Player.findOne.mockResolvedValue(null);

      await expect(
        repository.findRunningSeatElsewhere(12, 100)
      ).resolves.toBeNull();
    });
  });

  describe('countSeats', () => {
    test('counts players in a session', async () => {
      Player.count.mockResolvedValue(3);

      await expect(repository.countSeats(100)).resolves.toBe(3);

      expect(Player.count).toHaveBeenCalledWith({
        where: { session_id: 100 },
      });
    });
  });

  describe('findByNickname', () => {
    test('finds a player by nickname within a session', async () => {
      const player = { player_id: 1, session_id: 100, nickname: 'PlayerOne' };
      Player.findOne.mockResolvedValue(player);

      await expect(
        repository.findByNickname(100, 'PlayerOne')
      ).resolves.toBe(player);

      expect(Player.findOne).toHaveBeenCalledWith({
        where: { session_id: 100, nickname: 'PlayerOne' },
      });
    });

    test('returns null when the nickname is not found', async () => {
      Player.findOne.mockResolvedValue(null);

      await expect(
        repository.findByNickname(100, 'Missing')
      ).resolves.toBeNull();
    });
  });

  describe('create', () => {
    test('creates a player and returns the created record', async () => {
      const data = {
        session_id: 100,
        user_id: 12,
        nickname: 'PlayerOne',
      };
      const created = { player_id: 1, ...data };
      Player.create.mockResolvedValue(created);

      await expect(repository.create(data)).resolves.toBe(created);

      expect(Player.create).toHaveBeenCalledWith(data);
    });
  });

  describe('update', () => {
    test('updates a player with default options', async () => {
      const changes = { nickname: 'UpdatedName' };
      const updated = { player_id: 1, ...changes };
      const player = {
        update: jest.fn().mockResolvedValue(updated),
      };

      await expect(repository.update(player, changes)).resolves.toBe(updated);

      expect(player.update).toHaveBeenCalledWith(changes, {});
    });

    test('passes supplied options to the player update method', async () => {
      const changes = { total_stars: 10 };
      const options = { transaction: { id: 'tx-2' } };
      const player = {
        update: jest.fn().mockResolvedValue([1]),
      };

      await expect(
        repository.update(player, changes, options)
      ).resolves.toEqual([1]);

      expect(player.update).toHaveBeenCalledWith(changes, options);
    });
  });

  describe('findAllBySession', () => {
    test('finds players ordered by stars, response time, and player ID', async () => {
      const players = [{ player_id: 1 }, { player_id: 2 }];
      Player.findAll.mockResolvedValue(players);

      await expect(repository.findAllBySession(100)).resolves.toBe(players);

      expect(Player.findAll).toHaveBeenCalledWith({
        where: { session_id: 100 },
        order: [
          ['total_stars', 'DESC'],
          ['total_response_time', 'ASC'],
          ['player_id', 'ASC'],
        ],
      });
    });
  });
});
