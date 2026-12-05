'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.addConstraint('users', {
      fields: ['school_id'],
      type: 'unique',
      name: 'users_school_id_key',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('users', 'users_school_id_key');
  },
};
