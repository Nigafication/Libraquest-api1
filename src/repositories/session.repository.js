const { GameSession } = require('../models');

function findByCode(joinCode) { return GameSession.findOne({ where: { join_code: joinCode } }); }
function findById(id) { return GameSession.findByPk(id); }
function create(data) { return GameSession.create(data); }
function update(session, changes) { return session.update(changes); }

module.exports = { findByCode, findById, create, update };
