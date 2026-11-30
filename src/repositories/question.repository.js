const { Question } = require('../models');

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
    where: {
      set_id: setId,
      question_id: questionId,
    },
  });
}

function create(data) {
  return Question.create(data);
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
  findAllBySet,
  findById,
  findBySetAndId,
  create,
  bulkCreate,
  update,
  remove,
};
