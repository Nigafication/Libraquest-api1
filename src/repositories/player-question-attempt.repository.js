const { PlayerQuestionAttempt } = require('../models');

function create(data, options = {}) {
  return PlayerQuestionAttempt.create(data, options);
}

function bulkCreate(attempts, options = {}) {
  return PlayerQuestionAttempt.bulkCreate(attempts, options);
}

function findById(attemptId, options = {}) {
  return PlayerQuestionAttempt.findByPk(attemptId, options);
}

function findByPlayerAndPosition(playerId, position, options = {}) {
  return PlayerQuestionAttempt.findOne({
    where: {
      player_id: playerId,
      sequence_position: position,
    },
    ...options,
  });
}

function findAllByPlayer(playerId, options = {}) {
  return PlayerQuestionAttempt.findAll({
    where: { player_id: playerId },
    order: [['sequence_position', 'ASC']],
    ...options,
  });
}

function update(attempt, changes, options = {}) {
  return attempt.update(changes, options);
}

function countByPlayer(playerId, options = {}) {
  return PlayerQuestionAttempt.count({
    where: { player_id: playerId },
    ...options,
  });
}

module.exports = {
  create,
  bulkCreate,
  findById,
  findByPlayerAndPosition,
  findAllByPlayer,
  update,
  countByPlayer,
};
