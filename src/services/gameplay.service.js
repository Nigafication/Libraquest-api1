const { sequelize } = require('../models');
const sessionRepository = require('../repositories/session.repository');
const playerRepository = require('../repositories/player.repository');
const questionRepository = require('../repositories/question.repository');
const attemptRepository = require('../repositories/player-question-attempt.repository');
const {
  TOTAL_QUESTIONS,
  QUESTION_TIME_LIMITS,
} = require('../config/gameplay');
const { forbidden, notFound, conflict } = require('../errors/app-error');
const { calculateStarsAwarded } = require('../utils/gameplay-scoring');

function shuffle(items) {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

async function initializeSequence(code, user) {
  return sequelize.transaction(async (transaction) => {
    const session = await sessionRepository.findByCode(code, {
      transaction,
    });

    if (!session) {
      throw notFound('SESSION_NOT_FOUND', `No game has the join code ${code}.`);
    }

    if (session.status !== 'RUNNING') {
      throw conflict('SESSION_NOT_RUNNING', 'This game is not currently running.');
    }

    const player = await playerRepository.findSeat(
      session.session_id,
      user.user_id,
      {
        transaction,
        lock: transaction.LOCK.UPDATE,
      }
    );

    if (!player) {
      throw forbidden('You must join this game before playing.');
    }

    const existingAttempts = await attemptRepository.findAllByPlayer(
      player.player_id,
      { transaction }
    );

    if (existingAttempts.length > 0) {
      if (existingAttempts.length !== TOTAL_QUESTIONS) {
        throw conflict(
          'GAMEPLAY_SEQUENCE_INCOMPLETE',
          'Your saved question sequence is incomplete.'
        );
      }

      return { session, player, attempts: existingAttempts };
    }

    const questions = await questionRepository.findAllBySet(
      session.question_set_id,
      { transaction }
    );

    if (questions.length < TOTAL_QUESTIONS) {
      throw conflict(
        'INSUFFICIENT_QUESTIONS',
        `This game needs at least ${TOTAL_QUESTIONS} questions to start playing.`
      );
    }

    const selectedQuestions = shuffle(questions).slice(0, TOTAL_QUESTIONS);
    const choices = ['A', 'B', 'C', 'D'];

    const attempts = selectedQuestions.map((question, index) => ({
      player_id: player.player_id,
      question_id: question.question_id,
      sequence_position: index + 1,
      choice_order: shuffle(choices),
      started_at: null,
      answered_at: null,
      selected_option: null,
      is_correct: null,
      response_time_ms: null,
      stars_awarded: 0,
    }));

    const savedAttempts = await attemptRepository.bulkCreate(attempts, {
      transaction,
    });

    return { session, player, attempts: savedAttempts };
  });
}

async function getCurrentQuestion(code, user) {
  await initializeSequence(code, user);

  return sequelize.transaction(async (transaction) => {
    const session = await sessionRepository.findByCode(code, {
      transaction,
    });

    if (!session) {
      throw notFound('SESSION_NOT_FOUND', `No game has the join code ${code}.`);
    }

    if (session.status !== 'RUNNING') {
      throw conflict('SESSION_NOT_RUNNING', 'This game is not currently running.');
    }

    const player = await playerRepository.findSeat(
      session.session_id,
      user.user_id,
      {
        transaction,
        lock: transaction.LOCK.UPDATE,
      }
    );

    if (!player) {
      throw forbidden('You must join this game before playing.');
    }

    const attempts = await attemptRepository.findAllByPlayer(
      player.player_id,
      { transaction }
    );

    let currentAttempt = attempts.find((attempt) => !attempt.answered_at);

    while (currentAttempt) {
      const now = new Date();
      const position = currentAttempt.sequence_position;
      const timeLimitSeconds = QUESTION_TIME_LIMITS[position];

      if (!currentAttempt.started_at) {
        await attemptRepository.update(
          currentAttempt,
          { started_at: now },
          { transaction }
        );

        currentAttempt.started_at = now;
        break;
      }

      const elapsedMs = now.getTime() - new Date(currentAttempt.started_at).getTime();
      const timeLimitMs = timeLimitSeconds * 1000;

      if (elapsedMs < timeLimitMs) {
        break;
      }

      await attemptRepository.update(
        currentAttempt,
        {
          answered_at: now,
          is_correct: false,
          response_time_ms: timeLimitMs,
          stars_awarded: 0,
        },
        { transaction }
      );

      await playerRepository.update(
        player,
        {
          total_response_time:
            Number(player.total_response_time) + timeLimitSeconds,
        },
        { transaction }
      );

      currentAttempt = attempts.find((attempt) => !attempt.answered_at);
    }

    if (!currentAttempt) {
      if (!player.completed) {
        await playerRepository.update(
          player,
          { completed: true },
          { transaction }
        );
      }

      return {
        completed: true,
        total_stars: player.total_stars,
        total_response_time: player.total_response_time,
      };
    }

    const question = await questionRepository.findById(
      currentAttempt.question_id,
      { transaction }
    );

    if (!question) {
      throw notFound('QUESTION_NOT_FOUND', 'The assigned question could not be found.');
    }

    const timeLimitSeconds =
      QUESTION_TIME_LIMITS[currentAttempt.sequence_position];

    const elapsedMs = Math.max(
      0,
      new Date().getTime() - new Date(currentAttempt.started_at).getTime()
    );

    const remainingMs = Math.max(0, timeLimitSeconds * 1000 - elapsedMs);

    const options = currentAttempt.choice_order.map((originalOption, index) => ({
      label: ['A', 'B', 'C', 'D'][index],
      text: question[`option_${originalOption.toLowerCase()}`],
    }));

    return {
      completed: false,
      position: currentAttempt.sequence_position,
      total_questions: TOTAL_QUESTIONS,
      question: question.question_text,
      options,
      time_limit_seconds: timeLimitSeconds,
      remaining_seconds: Math.ceil(remainingMs / 1000),
    };
  });
}

async function submitAnswer(code, position, answer, user) {
  await initializeSequence(code, user);

  return sequelize.transaction(async (transaction) => {
    const session = await sessionRepository.findByCode(code, {
      transaction,
    });

    if (!session) {
      throw notFound('SESSION_NOT_FOUND', `No game has the join code ${code}.`);
    }

    if (session.status !== 'RUNNING') {
      throw conflict('SESSION_NOT_RUNNING', 'This game is not currently running.');
    }

    const player = await playerRepository.findSeat(
      session.session_id,
      user.user_id,
      {
        transaction,
        lock: transaction.LOCK.UPDATE,
      }
    );

    if (!player) {
      throw forbidden('You must join this game before playing.');
    }

    const attempts = await attemptRepository.findAllByPlayer(
      player.player_id,
      { transaction }
    );

    const currentAttempt = attempts.find((attempt) => !attempt.answered_at);

    if (!currentAttempt) {
      throw conflict('GAMEPLAY_COMPLETED', 'You have already completed this game.');
    }

    if (currentAttempt.sequence_position !== position) {
      throw conflict(
        'QUESTION_NOT_CURRENT',
        'You can only answer your current question.'
      );
    }

    const attempt = await attemptRepository.findByPlayerAndPosition(
      player.player_id,
      position,
      {
        transaction,
        lock: transaction.LOCK.UPDATE,
      }
    );

    if (!attempt || attempt.answered_at || !attempt.started_at) {
      throw conflict(
        'QUESTION_NOT_ACTIVE',
        'This question is not currently accepting answers.'
      );
    }

    const now = new Date();
    const timeLimitSeconds = QUESTION_TIME_LIMITS[position];
    const timeLimitMs = timeLimitSeconds * 1000;
    const elapsedMs = Math.max(
      0,
      now.getTime() - new Date(attempt.started_at).getTime()
    );

    if (elapsedMs >= timeLimitMs) {
      await attemptRepository.update(
        attempt,
        {
          answered_at: now,
          is_correct: false,
          response_time_ms: timeLimitMs,
          stars_awarded: 0,
        },
        { transaction }
      );

      await playerRepository.update(
        player,
        {
          total_response_time:
            Number(player.total_response_time) + timeLimitSeconds,
        },
        { transaction }
      );

      return {
        accepted: false,
        timed_out: true,
        position,
        stars_awarded: 0,
        total_stars: player.total_stars,
      };
    }

    const displayedChoices = ['A', 'B', 'C', 'D'];
    const displayedIndex = displayedChoices.indexOf(answer);

    if (displayedIndex === -1) {
      throw conflict('INVALID_DISPLAYED_ANSWER', 'The submitted answer is invalid.');
    }

    const originalOption = attempt.choice_order[displayedIndex];

    const question = await questionRepository.findById(
      attempt.question_id,
      { transaction }
    );

    if (!question) {
      throw notFound('QUESTION_NOT_FOUND', 'The assigned question could not be found.');
    }

    const isCorrect = originalOption === question.correct_option;
    const responseTimeMs = Math.min(Math.floor(elapsedMs), timeLimitMs);

    // Award stars according to the approved response-time thresholds.
    const starsAwarded = calculateStarsAwarded(responseTimeMs, timeLimitMs, isCorrect);

    await attemptRepository.update(
      attempt,
      {
        answered_at: now,
        selected_option: originalOption,
        is_correct: isCorrect,
        response_time_ms: responseTimeMs,
        stars_awarded: starsAwarded,
      },
      { transaction }
    );

    await playerRepository.update(
      player,
      {
        total_response_time:
          Number(player.total_response_time) + responseTimeMs / 1000,
        total_stars:
          Number(player.total_stars) + starsAwarded,
      },
      { transaction }
    );

    return {
      accepted: true,
      timed_out: false,
      position,
      is_correct: isCorrect,
      response_time_ms: responseTimeMs,
      stars_awarded: starsAwarded,
      total_stars: player.total_stars,
    };
  });
}

module.exports = {
  initializeSequence,
  getCurrentQuestion,
  submitAnswer,
};
