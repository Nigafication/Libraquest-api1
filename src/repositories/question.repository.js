const { Op } = require('sequelize');
const { Question } = require('../models');

function findPageBySet(setId, { limit, offset, sort, order, q }) {
  const where = { set_id: setId };

  if (q) {
    where.question_text = { [Op.iLike]: `%${q}%` };
  }

  const ordering = [[sort, order.toUpperCase()]];
  if (sort !== 'question_id') ordering.push(['question_id', 'ASC']);

  return Question.findAndCountAll({
    where,
    limit,
    offset,
    order: ordering,
  });
}

function findAllBySet(setId, options = {}) {
  return Question.findAll({
    where: { set_id: setId },
    order: [['question_id', 'ASC']],
    ...options,
  });
}

function findById(id, options = {}) {
  return Question.findByPk(id, options);
}

function findBySetAndId(setId, questionId) {
  return Question.findOne({
    where: { set_id: setId, question_id: questionId },
  });
}

function create(data, options = {}) {
  return Question.create(data, options);
}

function bulkCreate(questions, options = {}) {
  return Question.bulkCreate(questions, options);
}

function update(question, changes) {
  return question.update(changes);
}

function remove(question) {
  return question.destroy();
}

module.exports = {
  findPageBySet,
  findAllBySet,
  findById,
  findBySetAndId,
  create,
  bulkCreate,
  update,
  remove,
};
