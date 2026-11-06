'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('question_sets', 'host_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: 'users', key: 'user_id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    });
    await queryInterface.addColumn('question_sets', 'is_public', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await queryInterface.sequelize.query('UPDATE question_sets SET host_id = 1 WHERE host_id IS NULL');
    await queryInterface.changeColumn('question_sets', 'host_id', { type: Sequelize.INTEGER, allowNull: false });
    await queryInterface.changeColumn('question_sets', 'description', { type: Sequelize.TEXT, allowNull: true });
    await queryInterface.changeColumn('question_sets', 'grade_level', { type: Sequelize.STRING(20), allowNull: true });

    await queryInterface.addColumn('game_sessions', 'started_at', { type: Sequelize.DATE, allowNull: true });
    await queryInterface.addColumn('game_sessions', 'max_players', { type: Sequelize.INTEGER, allowNull: false, defaultValue: 30 });
    await queryInterface.sequelize.query('UPDATE game_sessions SET started_at = "createdAt" WHERE started_at IS NULL');

    await queryInterface.addConstraint('players', {
      fields: ['session_id', 'nickname'],
      type: 'unique',
      name: 'players_session_id_nickname_unique',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('players', 'players_session_id_nickname_unique');
    await queryInterface.removeColumn('game_sessions', 'max_players');
    await queryInterface.removeColumn('game_sessions', 'started_at');
    await queryInterface.removeColumn('question_sets', 'is_public');
    await queryInterface.removeColumn('question_sets', 'host_id');
  },
};
