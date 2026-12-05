module.exports = (sequelize, DataTypes) => sequelize.define('Question', {
  question_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  set_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  question_text: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  option_a: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  option_b: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  option_c: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  option_d: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  correct_option: {
    type: DataTypes.STRING(1),
    allowNull: false,
    validate: {
      isIn: [['A', 'B', 'C', 'D']],
    },
  },
}, {
  tableName: 'questions',
  timestamps: true,
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
});
