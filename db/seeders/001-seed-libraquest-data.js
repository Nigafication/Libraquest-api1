'use strict';

const createdAt = new Date('2026-01-01T00:00:00.000Z');
const endedAt = new Date('2026-01-01T01:00:00.000Z');

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert('users', [
      { user_id: 1, school_id: 'SOR-0001', full_name: 'LibraQuest Host', email: 'host@libraquest.local', role: 'host', createdAt, updatedAt: createdAt },
      { user_id: 2, school_id: 'SOR-0002', full_name: 'Maria Santos', email: 'maria@libraquest.local', role: 'player', createdAt, updatedAt: createdAt },
      { user_id: 3, school_id: 'SOR-0003', full_name: 'Juan Dela Cruz', email: 'juan@libraquest.local', role: 'player', createdAt, updatedAt: createdAt },
      { user_id: 4, school_id: 'SOR-0004', full_name: 'Ana Reyes', email: 'ana@libraquest.local', role: 'player', createdAt, updatedAt: createdAt },
      { user_id: 5, school_id: 'SOR-0005', full_name: 'LibraQuest Co Host', email: 'cohost@libraquest.local', role: 'host', createdAt, updatedAt: createdAt },
      { user_id: 6, school_id: 'SOR-0006', full_name: 'Free LibraQuest Player', email: 'freeplayer@libraquest.local', role: 'player', createdAt, updatedAt: createdAt },
    ], { ignoreDuplicates: true });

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
    // Advance PostgreSQL sequences after inserting deterministic seed IDs.
    await queryInterface.sequelize.query("SELECT setval(pg_get_serial_sequence('users', 'user_id'), COALESCE((SELECT MAX(user_id) FROM users), 1))");
    await queryInterface.sequelize.query("SELECT setval(pg_get_serial_sequence('question_sets', 'set_id'), COALESCE((SELECT MAX(set_id) FROM question_sets), 1))");
    await queryInterface.sequelize.query("SELECT setval(pg_get_serial_sequence('game_sessions', 'session_id'), COALESCE((SELECT MAX(session_id) FROM game_sessions), 1))");
    await queryInterface.sequelize.query("SELECT setval(pg_get_serial_sequence('players', 'player_id'), COALESCE((SELECT MAX(player_id) FROM players), 1))");
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('players', { session_id: 1 });
    await queryInterface.bulkDelete('game_sessions', { session_id: 1 });
    await queryInterface.bulkDelete('question_sets', { set_id: [1, 2] });
    await queryInterface.bulkDelete('users', { user_id: [1, 2, 3, 4, 5, 6] });
  },
};
