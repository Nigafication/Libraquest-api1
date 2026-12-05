'use strict';

const bcrypt = require('bcryptjs');

const createdAt = new Date('2026-01-01T00:00:00.000Z');
const endedAt = new Date('2026-01-01T01:00:00.000Z');

const questions = [
  {
    question_id: 1,
    question_text: 'What is the main purpose of a library catalog?',
    option_a: 'To record library expenses',
    option_b: 'To help users find library resources',
    option_c: 'To list library employees',
    option_d: 'To record student attendance',
    correct_option: 'B',
  },
  {
    question_id: 2,
    question_text: 'What does a call number help identify?',
    option_a: 'The price of a book',
    option_b: 'The author’s home address',
    option_c: 'The location of an item in the library',
    option_d: 'The number of library employees',
    correct_option: 'C',
  },
  {
    question_id: 3,
    question_text: 'Which source is commonly used for quick factual information?',
    option_a: 'An encyclopedia',
    option_b: 'A personal diary',
    option_c: 'A novel',
    option_d: 'A comic book',
    correct_option: 'A',
  },
  {
    question_id: 4,
    question_text: 'Which type of book mainly contains imaginary stories?',
    option_a: 'Dictionary',
    option_b: 'Atlas',
    option_c: 'Almanac',
    option_d: 'Fiction',
    correct_option: 'D',
  },
  {
    question_id: 5,
    question_text: 'What is plagiarism?',
    option_a: 'Reading several books',
    option_b: 'Using another person’s work without proper credit',
    option_c: 'Writing a book review',
    option_d: 'Borrowing a library book',
    correct_option: 'B',
  },
  {
    question_id: 6,
    question_text: 'Why should sources be cited in academic work?',
    option_a: 'To give credit to the original authors',
    option_b: 'To make the document longer',
    option_c: 'To avoid reading the sources',
    option_d: 'To replace the conclusion',
    correct_option: 'A',
  },
  {
    question_id: 7,
    question_text: 'What is a scholarly journal?',
    option_a: 'A personal notebook',
    option_b: 'A daily newspaper advertisement',
    option_c: 'A publication containing academic articles',
    option_d: 'A library membership card',
    correct_option: 'C',
  },
  {
    question_id: 8,
    question_text: 'What is the purpose of a library circulation desk?',
    option_a: 'To repair computers',
    option_b: 'To publish textbooks',
    option_c: 'To organize school examinations',
    option_d: 'To manage borrowing and returning materials',
    correct_option: 'D',
  },
  {
    question_id: 9,
    question_text: 'What does ISBN stand for?',
    option_a: 'International Standard Book Number',
    option_b: 'International School Book Network',
    option_c: 'Internal System Book Name',
    option_d: 'Integrated Student Book Note',
    correct_option: 'A',
  },
  {
    question_id: 10,
    question_text: 'Which library resource is designed to help locate books by subject?',
    option_a: 'Attendance sheet',
    option_b: 'Subject catalog',
    option_c: 'Library floor plan',
    option_d: 'Borrower receipt',
    correct_option: 'B',
  },
].map((question) => ({
  set_id: 1,
  ...question,
  createdAt,
  updatedAt: createdAt,
}));

const playerAttemptPlans = [
  {
    player_id: 1,
    stars: [5, 5, 5, 0, 0, 0, 0, 0, 0, 0],
    responseTimes: [
      1000, 1000, 1000, 5000, 5000,
      5000, 5000, 6500, 6500, 6500,
    ],
  },
  {
    player_id: 2,
    stars: [5, 5, 1, 1, 0, 0, 0, 0, 0, 0],
    responseTimes: [
      1000, 1000, 16000, 13000, 1200,
      1200, 1200, 1200, 1200, 1200,
    ],
  },
  {
    player_id: 3,
    stars: [5, 3, 1, 0, 0, 0, 0, 0, 0, 0],
    responseTimes: [
      1000, 9000, 16000, 1385, 1385,
      1385, 1385, 1385, 1385, 1390,
    ],
  },
];

const correctOptions = questions.map((question) => question.correct_option);

const attempts = playerAttemptPlans.flatMap((plan) =>
  plan.stars.map((starsAwarded, index) => {
    const position = index + 1;
    const questionId = position;
    const correctOption = correctOptions[index];
    const isCorrect = starsAwarded > 0;
    const responseTimeMs = plan.responseTimes[index];
    const startedAt = new Date(
      createdAt.getTime()
      + (plan.player_id - 1) * 10 * 60 * 1000
      + (position - 1) * 30 * 1000
    );
    const answeredAt = new Date(
      startedAt.getTime() + responseTimeMs
    );

    return {
      attempt_id: (plan.player_id - 1) * 10 + position,
      player_id: plan.player_id,
      question_id: questionId,
      sequence_position: position,
      choice_order: JSON.stringify(['A', 'B', 'C', 'D']),
      started_at: startedAt,
      answered_at: answeredAt,
      selected_option: isCorrect
        ? correctOption
        : ['A', 'B', 'C', 'D'].find((option) => option !== correctOption),
      is_correct: isCorrect,
      response_time_ms: responseTimeMs,
      stars_awarded: starsAwarded,
      createdAt: startedAt,
      updatedAt: answeredAt,
    };
  })
);

module.exports = {
  async up(queryInterface) {
    const demoPasswordHash = await bcrypt.hash('Aklat-Demo-2026', 10);

    await queryInterface.bulkInsert('users', [
      { user_id: 1, school_id: 'SOR-0001', full_name: 'LibraQuest Host', email: 'host@libraquest.local', role: 'host', createdAt, updatedAt: createdAt },
      { user_id: 2, school_id: 'SOR-0002', full_name: 'Maria Santos', email: 'maria@libraquest.local', role: 'player', createdAt, updatedAt: createdAt },
      { user_id: 3, school_id: 'SOR-0003', full_name: 'Juan Dela Cruz', email: 'juan@libraquest.local', role: 'player', createdAt, updatedAt: createdAt },
      { user_id: 4, school_id: 'SOR-0004', full_name: 'Ana Reyes', email: 'ana@libraquest.local', role: 'player', createdAt, updatedAt: createdAt },
      { user_id: 5, school_id: 'SOR-0005', full_name: 'LibraQuest Co Host', email: 'cohost@libraquest.local', role: 'host', createdAt, updatedAt: createdAt },
      { user_id: 6, school_id: 'SOR-0006', full_name: 'Free LibraQuest Player', email: 'freeplayer@libraquest.local', role: 'player', createdAt, updatedAt: createdAt },
    ], { ignoreDuplicates: true });

    // Set demo passwords only for seeded accounts that do not have one.
    // Existing non-null password hashes are never overwritten.
    await queryInterface.sequelize.query(
      `UPDATE users
       SET password_hash = :passwordHash
       WHERE school_id IN (
         'SOR-0001',
         'SOR-0002',
         'SOR-0003',
         'SOR-0004',
         'SOR-0005',
         'SOR-0006'
       )
       AND password_hash IS NULL`,
      {
        replacements: { passwordHash: demoPasswordHash },
      }
    );

    await queryInterface.bulkInsert('question_sets', [
      { set_id: 1, title: 'Library Fundamentals', description: 'A sample LibraQuest question set about library and reading fundamentals.', subject: 'Library Science', grade_level: 'College', host_id: 1, is_public: true, createdAt, updatedAt: createdAt },
      { set_id: 2, title: 'Reading Race Challenge', description: 'A second set for Week 11 ownership tests.', subject: 'Reading', grade_level: 'College', host_id: 5, is_public: false, createdAt, updatedAt: createdAt },
    ], { ignoreDuplicates: true });

    await queryInterface.bulkInsert('game_sessions', [
      { session_id: 1, host_id: 1, question_set_id: 1, join_code: '482913', status: 'completed', started_at: createdAt, ended_at: endedAt, max_players: 30, createdAt, updatedAt: endedAt },
    ], { ignoreDuplicates: true });

    await queryInterface.bulkInsert('players', [
      { player_id: 1, session_id: 1, user_id: 2, nickname: 'Maria', total_stars: 15, total_response_time: 42.5, completed: true, createdAt, updatedAt: endedAt },
      { player_id: 2, session_id: 1, user_id: 3, nickname: 'Juan', total_stars: 12, total_response_time: 38.2, completed: true, createdAt, updatedAt: endedAt },
      { player_id: 3, session_id: 1, user_id: 4, nickname: 'Ana', total_stars: 9, total_response_time: 35.7, completed: true, createdAt, updatedAt: endedAt },
    ], { ignoreDuplicates: true });

    await queryInterface.bulkInsert('questions', questions, {
      ignoreDuplicates: true,
    });

    await queryInterface.bulkInsert('player_question_attempts', attempts, {
      ignoreDuplicates: true,
    });

    // Advance PostgreSQL sequences after inserting deterministic seed IDs.
    await queryInterface.sequelize.query("SELECT setval(pg_get_serial_sequence('users', 'user_id'), COALESCE((SELECT MAX(user_id) FROM users), 1))");
    await queryInterface.sequelize.query("SELECT setval(pg_get_serial_sequence('question_sets', 'set_id'), COALESCE((SELECT MAX(set_id) FROM question_sets), 1))");
    await queryInterface.sequelize.query("SELECT setval(pg_get_serial_sequence('game_sessions', 'session_id'), COALESCE((SELECT MAX(session_id) FROM game_sessions), 1))");
    await queryInterface.sequelize.query("SELECT setval(pg_get_serial_sequence('players', 'player_id'), COALESCE((SELECT MAX(player_id) FROM players), 1))");
    await queryInterface.sequelize.query("SELECT setval(pg_get_serial_sequence('questions', 'question_id'), COALESCE((SELECT MAX(question_id) FROM questions), 1))");
    await queryInterface.sequelize.query("SELECT setval(pg_get_serial_sequence('player_question_attempts', 'attempt_id'), COALESCE((SELECT MAX(attempt_id) FROM player_question_attempts), 1))");
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('player_question_attempts', {
      player_id: [1, 2, 3],
    });
    await queryInterface.bulkDelete('questions', { set_id: 1 });
    await queryInterface.bulkDelete('players', { session_id: 1 });
    await queryInterface.bulkDelete('game_sessions', { session_id: 1 });
    await queryInterface.bulkDelete('question_sets', { set_id: [1, 2] });
    await queryInterface.bulkDelete('users', { user_id: [1, 2, 3, 4, 5, 6] });
  },
};
