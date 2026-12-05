'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.addConstraint('player_question_attempts', {
      fields: ['player_id', 'question_id'],
      type: 'unique',
      name: 'player_question_attempts_player_question_unique',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint(
      'player_question_attempts',
      'player_question_attempts_player_question_unique'
    );
  },
};
