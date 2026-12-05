const { Sequelize, DataTypes } = require('sequelize');
const env = require('../config/env');
const dbConfig = require('../config/database')[env.nodeEnv];

const { use_env_variable: useEnvVariable, ...sequelizeOptions } = dbConfig;

const sequelize = useEnvVariable
  ? new Sequelize(process.env[useEnvVariable], sequelizeOptions)
  : new Sequelize(
      dbConfig.database,
      dbConfig.username,
      dbConfig.password,
      sequelizeOptions
    );

const User = require('./user')(sequelize, DataTypes);
const QuestionSet = require('./question-set')(sequelize, DataTypes);
const GameSession = require('./game-session')(sequelize, DataTypes);
const Player = require('./player')(sequelize, DataTypes);
const Question = require('./question')(sequelize, DataTypes);
const PlayerQuestionAttempt = require('./player-question-attempt')(sequelize, DataTypes);

User.hasMany(QuestionSet, { foreignKey: 'host_id' });
QuestionSet.belongsTo(User, { foreignKey: 'host_id', as: 'host' });
QuestionSet.hasMany(Question, { foreignKey: 'set_id', onDelete: 'CASCADE' });
Question.belongsTo(QuestionSet, { foreignKey: 'set_id' });
Player.hasMany(PlayerQuestionAttempt, { foreignKey: 'player_id', onDelete: 'CASCADE' });
PlayerQuestionAttempt.belongsTo(Player, { foreignKey: 'player_id' });
Question.hasMany(PlayerQuestionAttempt, { foreignKey: 'question_id', onDelete: 'CASCADE' });
PlayerQuestionAttempt.belongsTo(Question, { foreignKey: 'question_id' });
User.hasMany(GameSession, { foreignKey: 'host_id' });
GameSession.belongsTo(User, { foreignKey: 'host_id', as: 'host' });
QuestionSet.hasMany(GameSession, { foreignKey: 'question_set_id' });
GameSession.belongsTo(QuestionSet, { foreignKey: 'question_set_id', as: 'questionSet' });
GameSession.hasMany(Player, { foreignKey: 'session_id' });
Player.belongsTo(GameSession, { foreignKey: 'session_id' });
User.hasMany(Player, { foreignKey: 'user_id' });
Player.belongsTo(User, { foreignKey: 'user_id' });

module.exports = { sequelize, Sequelize, DataTypes, User, QuestionSet, GameSession, Player, Question, PlayerQuestionAttempt };
