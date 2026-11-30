const { QuestionSet } = require('../models');

function findPage(where, { limit, offset, sort, order }) {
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

function findById(id) {
  return QuestionSet.findByPk(id);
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

module.exports = { findPage, findById, create, update, remove };
