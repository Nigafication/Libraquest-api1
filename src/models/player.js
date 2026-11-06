module.exports = (sequelize, DataTypes) => sequelize.define('Player', {
  player_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  session_id: { type: DataTypes.INTEGER, allowNull: false },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  nickname: { type: DataTypes.STRING(20), allowNull: false },
  total_stars: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  total_response_time: { type: DataTypes.DOUBLE, allowNull: false, defaultValue: 0 },
  completed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
}, { tableName: 'players', timestamps: true, createdAt: 'createdAt', updatedAt: 'updatedAt' });
