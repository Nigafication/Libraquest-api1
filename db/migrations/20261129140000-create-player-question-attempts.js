'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('player_question_attempts', {
      attempt_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      player_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'players',
          key: 'player_id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      question_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'questions',
          key: 'question_id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      sequence_position: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      choice_order: {
        type: Sequelize.JSONB,
        allowNull: false,
      },
      started_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      answered_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      selected_option: {
        type: Sequelize.STRING(1),
        allowNull: true,
      },
      is_correct: {
        type: Sequelize.BOOLEAN,
        allowNull: true,
      },
      response_time_ms: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      stars_awarded: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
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

    await queryInterface.addConstraint('player_question_attempts', {
      fields: ['player_id', 'sequence_position'],
      type: 'unique',
      name: 'player_question_attempts_player_position_unique',
    });

    await queryInterface.addConstraint('player_question_attempts', {
      fields: ['sequence_position'],
      type: 'check',
      where: {
        sequence_position: {
          [Sequelize.Op.between]: [1, 10],
        },
      },
      name: 'player_question_attempts_position_check',
    });

    await queryInterface.addConstraint('player_question_attempts', {
      fields: ['choice_order'],
      type: 'check',
      where: Sequelize.literal(
        "jsonb_typeof(choice_order) = 'array' AND jsonb_array_length(choice_order) = 4 AND choice_order @> '[\"A\",\"B\",\"C\",\"D\"]'::jsonb AND choice_order <@ '[\"A\",\"B\",\"C\",\"D\"]'::jsonb"
      ),
      name: 'player_question_attempts_choice_order_check',
    });

    await queryInterface.addConstraint('player_question_attempts', {
      fields: ['selected_option'],
      type: 'check',
      where: {
        selected_option: ['A', 'B', 'C', 'D'],
      },
      name: 'player_question_attempts_selected_option_check',
    });

    await queryInterface.addConstraint('player_question_attempts', {
      fields: ['stars_awarded'],
      type: 'check',
      where: {
        stars_awarded: [0, 1, 3, 5],
      },
      name: 'player_question_attempts_stars_check',
    });

    await queryInterface.addConstraint('player_question_attempts', {
      fields: ['response_time_ms'],
      type: 'check',
      where: {
        response_time_ms: {
          [Sequelize.Op.gte]: 0,
        },
      },
      name: 'player_question_attempts_response_time_check',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('player_question_attempts');
  },
};
