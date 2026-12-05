const { GameSession } = require('../models');

function findByCode(joinCode, options = {}) {
  return GameSession.findOne({
    where: { join_code: joinCode },
    ...options,
  });
}

function findById(id) {
  return GameSession.findByPk(id);
}

function create(data) {
  return GameSession.create(data);
}

function update(session, changes) {
  return session.update(changes);
}

module.exports = { findByCode, findById, create, update };
