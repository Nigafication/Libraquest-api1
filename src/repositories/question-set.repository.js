const { Op } = require('sequelize');
const { QuestionSet, GameSession, Question } = require('../models');

function findPage(where, { limit, offset, sort, order, q }) {
  if (q) {
    where[Op.or] = ['title', 'subject', 'description'].map((field) => ({
      [field]: { [Op.iLike]: `%${q}%` },
    }));
  }
  const ordering = [[sort, order.toUpperCase()]];

  // Keep results in a stable order when multiple rows have the same value.
  if (sort !== 'set_id') {
    ordering.push(['set_id', 'ASC']);
  }

  return QuestionSet.findAndCountAll({
    where,
    limit,
    offset,
    order: ordering,
  });
}

function findById(id, { includeQuestions = false } = {}) {
  return QuestionSet.findByPk(
    id,
    includeQuestions ? { include: [{ model: Question }] } : {}
  );
}

function hasSessionsForSet(setId) {
  return GameSession.findOne({
    where: { question_set_id: setId },
    attributes: ['session_id'],
  }).then(Boolean);
}

function create(data) {
  return QuestionSet.create(data);
}

function update(questionSet, changes) {
  return questionSet.update(changes);
}

function remove(questionSet) {
  return questionSet.destroy();
}

module.exports = {
  findPage,
  findById,
  hasSessionsForSet,
  create,
  update,
  remove,
};
