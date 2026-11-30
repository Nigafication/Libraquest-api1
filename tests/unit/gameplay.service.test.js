jest.mock('../../src/models', () => ({
  sequelize: {
    transaction: jest.fn(async (callback) => callback({
      LOCK: { UPDATE: 'UPDATE' },
    })),
  },
}));

jest.mock('../../src/repositories/session.repository', () => ({
  findByCode: jest.fn(),
}));

jest.mock('../../src/repositories/player.repository', () => ({
  findSeat: jest.fn(),
  update: jest.fn(async (player, changes) => Object.assign(player, changes)),
}));

jest.mock('../../src/repositories/question.repository', () => ({
  findAllBySet: jest.fn(),
  findById: jest.fn(),
}));

jest.mock('../../src/repositories/player-question-attempt.repository', () => ({
  findAllByPlayer: jest.fn(),
  findByPlayerAndPosition: jest.fn(),
  bulkCreate: jest.fn(),
  update: jest.fn(async (attempt, changes) => Object.assign(attempt, changes)),
}));

const sessionRepository = require('../../src/repositories/session.repository');
const playerRepository = require('../../src/repositories/player.repository');
const questionRepository = require('../../src/repositories/question.repository');
const attemptRepository = require('../../src/repositories/player-question-attempt.repository');
const service = require('../../src/services/gameplay.service');
const { TOTAL_QUESTIONS } = require('../../src/config/gameplay');

describe('gameplay.service', () => {
  const user = { user_id: 12 };
  let session;
  let player;
  let attempts;
  let question;

  function makeAttempts() {
    return Array.from({ length: TOTAL_QUESTIONS }, (_, index) => ({
      player_id: 20,
      question_id: index + 1,
      sequence_position: index + 1,
      choice_order: ['A', 'B', 'C', 'D'],
      started_at: new Date(Date.now() - 100),
      answered_at: null,
      selected_option: null,
      is_correct: null,
      response_time_ms: null,
      stars_awarded: 0,
    }));
  }

  beforeEach(() => {
    jest.clearAllMocks();

    session = {
      session_id: 5,
      question_set_id: 8,
      status: 'RUNNING',
    };

    player = {
      player_id: 20,
      total_stars: 0,
      total_response_time: 0,
      completed: false,
    };

    attempts = makeAttempts();

    question = {
      question_id: 1,
      question_text: 'What is 2 + 2?',
      option_a: 'Four',
      option_b: 'Three',
      option_c: 'Five',
      option_d: 'Six',
      correct_option: 'A',
    };

    sessionRepository.findByCode.mockResolvedValue(session);
    playerRepository.findSeat.mockResolvedValue(player);
    attemptRepository.findAllByPlayer.mockResolvedValue(attempts);
    attemptRepository.findByPlayerAndPosition.mockImplementation(
      async (playerId, position) =>
        attempts.find((attempt) => attempt.sequence_position === position)
    );
    questionRepository.findById.mockResolvedValue(question);
  });

  describe('initializeSequence', () => {
    test('rejects a missing session', async () => {
      sessionRepository.findByCode.mockResolvedValue(null);

      await expect(service.initializeSequence('BAD', user))
        .rejects.toMatchObject({ status: 404, code: 'SESSION_NOT_FOUND' });
    });

    test('rejects a session that is not running', async () => {
      session.status = 'LOBBY';

      await expect(service.initializeSequence('ABCDE', user))
        .rejects.toMatchObject({ status: 409, code: 'SESSION_NOT_RUNNING' });

      expect(playerRepository.findSeat).not.toHaveBeenCalled();
    });

    test('rejects a user who has not joined the session', async () => {
      playerRepository.findSeat.mockResolvedValue(null);

      await expect(service.initializeSequence('ABCDE', user))
        .rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
    });

    test('rejects an incomplete saved question sequence', async () => {
      attemptRepository.findAllByPlayer.mockResolvedValue([attempts[0]]);

      await expect(service.initializeSequence('ABCDE', user))
        .rejects.toMatchObject({
          status: 409,
          code: 'GAMEPLAY_SEQUENCE_INCOMPLETE',
        });
    });

    test('reuses a complete saved question sequence', async () => {
      const result = await service.initializeSequence('ABCDE', user);

      expect(result).toEqual({ session, player, attempts });
      expect(questionRepository.findAllBySet).not.toHaveBeenCalled();
      expect(attemptRepository.bulkCreate).not.toHaveBeenCalled();
    });

    test('rejects a question set with too few questions', async () => {
      attemptRepository.findAllByPlayer.mockResolvedValue([]);
      questionRepository.findAllBySet.mockResolvedValue(
        Array.from({ length: 9 }, (_, index) => ({ question_id: index + 1 }))
      );

      await expect(service.initializeSequence('ABCDE', user))
        .rejects.toMatchObject({
          status: 409,
          code: 'INSUFFICIENT_QUESTIONS',
        });

      expect(attemptRepository.bulkCreate).not.toHaveBeenCalled();
    });

    test('creates a randomized sequence from the available questions', async () => {
      const questions = Array.from({ length: 12 }, (_, index) => ({
        question_id: index + 1,
      }));
      const saved = [{ sequence_position: 1 }];

      attemptRepository.findAllByPlayer.mockResolvedValue([]);
      questionRepository.findAllBySet.mockResolvedValue(questions);
      attemptRepository.bulkCreate.mockResolvedValue(saved);

      const result = await service.initializeSequence('ABCDE', user);

      expect(attemptRepository.bulkCreate).toHaveBeenCalledTimes(1);

      const [created, options] = attemptRepository.bulkCreate.mock.calls[0];

      expect(created).toHaveLength(TOTAL_QUESTIONS);
      expect(created.map((item) => item.sequence_position))
        .toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      expect(created.every((item) => item.player_id === player.player_id))
        .toBe(true);
      expect(created.every((item) => item.choice_order.length === 4))
        .toBe(true);
      expect(options).toEqual({ transaction: expect.any(Object) });
      expect(result.attempts).toBe(saved);
    });
  });

  describe('getCurrentQuestion', () => {
    test('starts the current question and returns its displayed options', async () => {
      attempts[0].started_at = null;

      const result = await service.getCurrentQuestion('ABCDE', user);

      expect(attemptRepository.update).toHaveBeenCalledWith(
        attempts[0],
        { started_at: expect.any(Date) },
        { transaction: expect.any(Object) }
      );
      expect(result).toMatchObject({
        completed: false,
        position: 1,
        total_questions: 10,
        question: question.question_text,
        time_limit_seconds: 30,
      });
      expect(result.options).toEqual([
        { label: 'A', text: 'Four' },
        { label: 'B', text: 'Three' },
        { label: 'C', text: 'Five' },
        { label: 'D', text: 'Six' },
      ]);
    });

    test('marks expired questions as timed out and advances to the next', async () => {
      attempts[0].started_at = new Date(Date.now() - 31000);
      attempts[1].started_at = null;
      questionRepository.findById.mockResolvedValue({
        ...question,
        question_id: 2,
      });

      const result = await service.getCurrentQuestion('ABCDE', user);

      expect(attempts[0]).toMatchObject({
        is_correct: false,
        response_time_ms: 30000,
        stars_awarded: 0,
      });
      expect(attempts[0].answered_at).toBeInstanceOf(Date);
      expect(player.total_response_time).toBe(30);
      expect(result.position).toBe(2);
    });

    test('returns completion when every question is answered', async () => {
      attempts.forEach((attempt) => {
        attempt.answered_at = new Date();
      });

      const result = await service.getCurrentQuestion('ABCDE', user);

      expect(result).toEqual({
        completed: true,
        total_stars: 0,
        total_response_time: 0,
      });
      expect(player.completed).toBe(true);
    });

    test('does not update an already completed player again', async () => {
      attempts.forEach((attempt) => {
        attempt.answered_at = new Date();
      });
      player.completed = true;

      await service.getCurrentQuestion('ABCDE', user);

      expect(playerRepository.update).not.toHaveBeenCalled();
    });

    test('rejects an assigned question that no longer exists', async () => {
      questionRepository.findById.mockResolvedValue(null);

      await expect(service.getCurrentQuestion('ABCDE', user))
        .rejects.toMatchObject({
          status: 404,
          code: 'QUESTION_NOT_FOUND',
        });
    });
  });

  describe('submitAnswer', () => {
    test('rejects a completed game', async () => {
      attempts.forEach((attempt) => {
        attempt.answered_at = new Date();
      });

      await expect(service.submitAnswer('ABCDE', 1, 'A', user))
        .rejects.toMatchObject({ status: 409, code: 'GAMEPLAY_COMPLETED' });
    });

    test('rejects an answer for the wrong question position', async () => {
      await expect(service.submitAnswer('ABCDE', 2, 'A', user))
        .rejects.toMatchObject({ status: 409, code: 'QUESTION_NOT_CURRENT' });
    });

    test('rejects an inactive question attempt', async () => {
      attempts[0].started_at = null;

      await expect(service.submitAnswer('ABCDE', 1, 'A', user))
        .rejects.toMatchObject({ status: 409, code: 'QUESTION_NOT_ACTIVE' });
    });

    test('records a timeout and awards no stars', async () => {
      attempts[0].started_at = new Date(Date.now() - 31000);

      const result = await service.submitAnswer('ABCDE', 1, 'A', user);

      expect(result).toMatchObject({
        accepted: false,
        timed_out: true,
        position: 1,
        stars_awarded: 0,
      });
      expect(attempts[0].is_correct).toBe(false);
      expect(attempts[0].response_time_ms).toBe(30000);
      expect(player.total_response_time).toBe(30);
    });

    test('rejects an invalid displayed answer', async () => {
      await expect(service.submitAnswer('ABCDE', 1, 'X', user))
        .rejects.toMatchObject({
          status: 409,
          code: 'INVALID_DISPLAYED_ANSWER',
        });
    });

    test('rejects an assigned question that no longer exists', async () => {
      questionRepository.findById.mockResolvedValue(null);

      await expect(service.submitAnswer('ABCDE', 1, 'A', user))
        .rejects.toMatchObject({
          status: 404,
          code: 'QUESTION_NOT_FOUND',
        });
    });

    test('records a correct displayed answer and awards stars', async () => {
      const result = await service.submitAnswer('ABCDE', 1, 'A', user);

      expect(result).toMatchObject({
        accepted: true,
        timed_out: false,
        position: 1,
        is_correct: true,
        stars_awarded: 5,
      });
      expect(attempts[0]).toMatchObject({
        selected_option: 'A',
        is_correct: true,
        stars_awarded: 5,
      });
      expect(attempts[0].answered_at).toBeInstanceOf(Date);
      expect(player.total_stars).toBe(5);
    });

    test('records an incorrect displayed answer with zero stars', async () => {
      const result = await service.submitAnswer('ABCDE', 1, 'B', user);

      expect(result).toMatchObject({
        accepted: true,
        is_correct: false,
        stars_awarded: 0,
      });
      expect(attempts[0].selected_option).toBe('B');
      expect(attempts[0].is_correct).toBe(false);
      expect(player.total_stars).toBe(0);
    });
  });
});

describe('gameplay.service transaction rechecks', () => {
  const user = { user_id: 12 };
  const session = {
    session_id: 5,
    question_set_id: 8,
    status: 'RUNNING',
  };
  const player = {
    player_id: 20,
    total_stars: 0,
    total_response_time: 0,
    completed: false,
  };
  const attempts = Array.from({ length: 10 }, (_, index) => ({
    player_id: 20,
    question_id: index + 1,
    sequence_position: index + 1,
    choice_order: ['A', 'B', 'C', 'D'],
    started_at: new Date(),
    answered_at: null,
  }));

  beforeEach(() => {
    jest.clearAllMocks();
    sessionRepository.findByCode.mockResolvedValue(session);
    playerRepository.findSeat.mockResolvedValue(player);
    attemptRepository.findAllByPlayer.mockResolvedValue(attempts);
  });

  describe('getCurrentQuestion rechecks', () => {
    test('rejects a session that disappears after sequence initialization', async () => {
      sessionRepository.findByCode
        .mockResolvedValueOnce(session)
        .mockResolvedValueOnce(null);

      await expect(service.getCurrentQuestion('ABCDE', user))
        .rejects.toMatchObject({
          status: 404,
          code: 'SESSION_NOT_FOUND',
        });
    });

    test('rejects a session that stops running after sequence initialization', async () => {
      sessionRepository.findByCode
        .mockResolvedValueOnce(session)
        .mockResolvedValueOnce({ ...session, status: 'CLOSED' });

      await expect(service.getCurrentQuestion('ABCDE', user))
        .rejects.toMatchObject({
          status: 409,
          code: 'SESSION_NOT_RUNNING',
        });
    });

    test('rejects a player who is no longer seated after sequence initialization', async () => {
      playerRepository.findSeat
        .mockResolvedValueOnce(player)
        .mockResolvedValueOnce(null);

      await expect(service.getCurrentQuestion('ABCDE', user))
        .rejects.toMatchObject({
          status: 403,
          code: 'FORBIDDEN',
        });
    });
  });

  describe('submitAnswer rechecks', () => {
    test('rejects a session that disappears after sequence initialization', async () => {
      sessionRepository.findByCode
        .mockResolvedValueOnce(session)
        .mockResolvedValueOnce(null);

      await expect(service.submitAnswer('ABCDE', 1, 'A', user))
        .rejects.toMatchObject({
          status: 404,
          code: 'SESSION_NOT_FOUND',
        });
    });

    test('rejects a session that stops running after sequence initialization', async () => {
      sessionRepository.findByCode
        .mockResolvedValueOnce(session)
        .mockResolvedValueOnce({ ...session, status: 'CLOSED' });

      await expect(service.submitAnswer('ABCDE', 1, 'A', user))
        .rejects.toMatchObject({
          status: 409,
          code: 'SESSION_NOT_RUNNING',
        });
    });

    test('rejects a player who is no longer seated after sequence initialization', async () => {
      playerRepository.findSeat
        .mockResolvedValueOnce(player)
        .mockResolvedValueOnce(null);

      await expect(service.submitAnswer('ABCDE', 1, 'A', user))
        .rejects.toMatchObject({
          status: 403,
          code: 'FORBIDDEN',
        });
    });
  });
});
