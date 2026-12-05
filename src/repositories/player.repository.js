const { Player, GameSession } = require('../models');

function findSeat(sessionId, userId, options = {}) {
  return Player.findOne({
    where: { session_id: sessionId, user_id: userId },
    ...options,
  });
}

function findRunningSeatElsewhere(userId, sessionId) {
  return Player.findOne({
    where: { user_id: userId },
    include: [{
      model: GameSession,
      where: {
        status: 'RUNNING',
        session_id: { [require('sequelize').Op.ne]: sessionId },
      },
      attributes: [],
    }],
  });
}

function countSeats(sessionId) {
  return Player.count({ where: { session_id: sessionId } });
}

function findByNickname(sessionId, nickname) {
  return Player.findOne({ where: { session_id: sessionId, nickname } });
}

function create(data) {
  return Player.create(data);
}

function update(player, changes, options = {}) {
  return player.update(changes, options);
}

function findAllBySession(sessionId) {
  return Player.findAll({
    where: { session_id: sessionId },
    order: [
      ['total_stars', 'DESC'],
      ['total_response_time', 'ASC'],
      ['player_id', 'ASC'],
    ],
  });
}

module.exports = {
  findSeat,
  findRunningSeatElsewhere,
  countSeats,
  findByNickname,
  create,
  update,
  findAllBySession,
};
