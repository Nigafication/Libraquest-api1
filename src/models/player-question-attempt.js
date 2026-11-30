module.exports = (sequelize, DataTypes) => sequelize.define('PlayerQuestionAttempt', {
  attempt_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  player_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  question_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  sequence_position: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
      max: 10,
    },
  },
  choice_order: {
    type: DataTypes.JSONB,
    allowNull: false,
    validate: {
      isValidChoiceOrder(value) {
        if (
          !Array.isArray(value) ||
          value.length !== 4 ||
          new Set(value).size !== 4 ||
          !value.every((choice) => ['A', 'B', 'C', 'D'].includes(choice))
        ) {
          throw new Error('Choice order must contain A, B, C, and D exactly once.');
        }
      },
    },
  },
  started_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  answered_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  selected_option: {
    type: DataTypes.STRING(1),
    allowNull: true,
    validate: {
      isIn: [['A', 'B', 'C', 'D']],
    },
  },
  is_correct: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
  },
  response_time_ms: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 0,
    },
  },
  stars_awarded: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      isIn: [[0, 1, 3, 5]],
    },
  },
}, {
  tableName: 'player_question_attempts',
  timestamps: true,
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
});
