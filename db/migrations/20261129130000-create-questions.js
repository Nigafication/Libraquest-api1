'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('questions', {
      question_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      set_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'question_sets',
          key: 'set_id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      question_text: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      option_a: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      option_b: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      option_c: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      option_d: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      correct_option: {
        type: Sequelize.STRING(1),
        allowNull: false,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });

    await queryInterface.addConstraint('questions', {
      fields: ['correct_option'],
      type: 'check',
      where: {
        correct_option: ['A', 'B', 'C', 'D'],
      },
      name: 'questions_correct_option_check',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('questions');
  },
};
