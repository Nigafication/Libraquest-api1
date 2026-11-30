jest.mock('../../src/models', () => ({
  PlayerQuestionAttempt: {
    create: jest.fn(),
    bulkCreate: jest.fn(),
    findByPk: jest.fn(),
    findOne: jest.fn(),
    findAll: jest.fn(),
    count: jest.fn(),
  },
}));

const { PlayerQuestionAttempt } = require('../../src/models');
const repository = require('../../src/repositories/player-question-attempt.repository');

describe('player-question-attempt.repository', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('create', () => {
    test('creates an attempt with default options', async () => {
      const data = { player_id: 12, sequence_position: 1 };
      const created = { attempt_id: 1, ...data };
      PlayerQuestionAttempt.create.mockResolvedValue(created);

      await expect(repository.create(data)).resolves.toBe(created);
      expect(PlayerQuestionAttempt.create).toHaveBeenCalledWith(data, {});
    });

    test('passes supplied options when creating an attempt', async () => {
      const data = { player_id: 12 };
      const options = { transaction: { id: 'tx-1' } };
      PlayerQuestionAttempt.create.mockResolvedValue({ attempt_id: 2 });

      await repository.create(data, options);

      expect(PlayerQuestionAttempt.create).toHaveBeenCalledWith(data, options);
    });
  });

  describe('bulkCreate', () => {
    test('bulk creates attempts with default options', async () => {
      const attempts = [
        { player_id: 12, sequence_position: 1 },
        { player_id: 12, sequence_position: 2 },
      ];
      const created = [{ attempt_id: 1 }, { attempt_id: 2 }];
      PlayerQuestionAttempt.bulkCreate.mockResolvedValue(created);

      await expect(repository.bulkCreate(attempts)).resolves.toBe(created);
      expect(PlayerQuestionAttempt.bulkCreate).toHaveBeenCalledWith(attempts, {});
    });

    test('passes supplied options to bulkCreate', async () => {
      const attempts = [{ player_id: 12 }];
      const options = { transaction: { id: 'tx-2' }, validate: true };
      PlayerQuestionAttempt.bulkCreate.mockResolvedValue([]);

      await repository.bulkCreate(attempts, options);

      expect(PlayerQuestionAttempt.bulkCreate).toHaveBeenCalledWith(
        attempts,
        options
      );
    });
  });

  describe('findById', () => {
    test('finds an attempt by primary key with default options', async () => {
      const attempt = { attempt_id: 7 };
      PlayerQuestionAttempt.findByPk.mockResolvedValue(attempt);

      await expect(repository.findById(7)).resolves.toBe(attempt);
      expect(PlayerQuestionAttempt.findByPk).toHaveBeenCalledWith(7, {});
    });

    test('passes supplied options to findByPk', async () => {
      const options = { transaction: { id: 'tx-3' }, lock: true };
      PlayerQuestionAttempt.findByPk.mockResolvedValue(null);

      await expect(repository.findById(404, options)).resolves.toBeNull();
      expect(PlayerQuestionAttempt.findByPk).toHaveBeenCalledWith(404, options);
    });
  });

  describe('findByPlayerAndPosition', () => {
    test('finds an attempt using player and sequence position', async () => {
      const attempt = { attempt_id: 8, player_id: 12, sequence_position: 3 };
      PlayerQuestionAttempt.findOne.mockResolvedValue(attempt);

      await expect(repository.findByPlayerAndPosition(12, 3)).resolves.toBe(
        attempt
      );

      expect(PlayerQuestionAttempt.findOne).toHaveBeenCalledWith({
        where: {
          player_id: 12,
          sequence_position: 3,
        },
      });
    });

    test('merges supplied options into the query', async () => {
      const options = {
        transaction: { id: 'tx-4' },
        lock: true,
        where: { player_id: 99 },
      };
      PlayerQuestionAttempt.findOne.mockResolvedValue(null);

      await expect(
        repository.findByPlayerAndPosition(12, 3, options)
      ).resolves.toBeNull();

      expect(PlayerQuestionAttempt.findOne).toHaveBeenCalledWith({
        where: { player_id: 99 },
        transaction: options.transaction,
        lock: true,
      });
    });
  });

  describe('findAllByPlayer', () => {
    test('finds all attempts in ascending sequence order', async () => {
      const attempts = [{ attempt_id: 1 }, { attempt_id: 2 }];
      PlayerQuestionAttempt.findAll.mockResolvedValue(attempts);

      await expect(repository.findAllByPlayer(12)).resolves.toBe(attempts);

      expect(PlayerQuestionAttempt.findAll).toHaveBeenCalledWith({
        where: { player_id: 12 },
        order: [['sequence_position', 'ASC']],
      });
    });

    test('allows supplied options to override default query options', async () => {
      const options = {
        transaction: { id: 'tx-5' },
        order: [['sequence_position', 'DESC']],
        where: { player_id: 99 },
      };
      PlayerQuestionAttempt.findAll.mockResolvedValue([]);

      await repository.findAllByPlayer(12, options);

      expect(PlayerQuestionAttempt.findAll).toHaveBeenCalledWith({
        where: { player_id: 99 },
        order: [['sequence_position', 'DESC']],
        transaction: options.transaction,
      });
    });
  });

  describe('update', () => {
    test('updates an attempt with default options', async () => {
      const changes = { stars_awarded: 5 };
      const updated = { attempt_id: 1, ...changes };
      const attempt = { update: jest.fn().mockResolvedValue(updated) };

      await expect(repository.update(attempt, changes)).resolves.toBe(updated);
      expect(attempt.update).toHaveBeenCalledWith(changes, {});
    });

    test('passes supplied options to the attempt update method', async () => {
      const changes = { is_correct: true };
      const options = { transaction: { id: 'tx-6' } };
      const attempt = { update: jest.fn().mockResolvedValue([1]) };

      await expect(
        repository.update(attempt, changes, options)
      ).resolves.toEqual([1]);

      expect(attempt.update).toHaveBeenCalledWith(changes, options);
    });
  });

  describe('countByPlayer', () => {
    test('counts attempts for a player with default options', async () => {
      PlayerQuestionAttempt.count.mockResolvedValue(4);

      await expect(repository.countByPlayer(12)).resolves.toBe(4);
      expect(PlayerQuestionAttempt.count).toHaveBeenCalledWith({
        where: { player_id: 12 },
      });
    });

    test('passes supplied options and returns the count', async () => {
      const options = { transaction: { id: 'tx-7' }, distinct: true };
      PlayerQuestionAttempt.count.mockResolvedValue(0);

      await expect(repository.countByPlayer(12, options)).resolves.toBe(0);
      expect(PlayerQuestionAttempt.count).toHaveBeenCalledWith({
        where: { player_id: 12 },
        ...options,
      });
    });
  });
});
