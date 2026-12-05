module.exports = (sequelize, DataTypes) => sequelize.define('QuestionSet', {
  set_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  host_id: { type: DataTypes.INTEGER, allowNull: false },
  title: { type: DataTypes.STRING(80), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  subject: { type: DataTypes.STRING(50), allowNull: false },
  grade_level: { type: DataTypes.STRING(20), allowNull: true },
  is_public: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  cover_image: { type: DataTypes.STRING(255), allowNull: true },
}, { tableName: 'question_sets', timestamps: true, createdAt: 'createdAt', updatedAt: 'updatedAt' });
