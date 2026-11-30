const questionRepository = require('../repositories/question.repository');
const questionSetRepository = require('../repositories/question-set.repository');
const { forbidden, notFound, badRequest } = require('../errors/app-error');

async function findSetOrFail(setId) {
  const questionSet = await questionSetRepository.findById(setId);

  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${setId}.`);
  }

  return questionSet;
}

function isOwner(questionSet, user) {
  return questionSet.host_id === user.user_id || String(user.role || '').toUpperCase() === 'ADMIN';
}

async function authorizeSet(setId, user) {
  const questionSet = await findSetOrFail(setId);

  if (!isOwner(questionSet, user)) {
    throw forbidden('This question set belongs to another host.');
  }

  return questionSet;
}

function questionJson(question) {
  return {
    question_id: question.question_id,
    set_id: question.set_id,
    question_text: question.question_text,
    option_a: question.option_a,
    option_b: question.option_b,
    option_c: question.option_c,
    option_d: question.option_d,
    correct_option: question.correct_option,
    created_at: question.createdAt,
    updated_at: question.updatedAt,
  };
}

async function list(setId, user) {
  await authorizeSet(setId, user);

  const questions = await questionRepository.findAllBySet(setId);
  return questions.map(questionJson);
}

async function create(setId, data, user) {
  await authorizeSet(setId, user);

  const question = await questionRepository.create({
    ...data,
    set_id: setId,
  });

  return questionJson(question);
}

async function update(setId, questionId, changes, user) {
  await authorizeSet(setId, user);

  if (Object.keys(changes).length === 0) {
    throw badRequest('EMPTY_UPDATE', 'Provide at least one question field to update.');
  }

  const question = await questionRepository.findBySetAndId(setId, questionId);

  if (!question) {
    throw notFound('QUESTION_NOT_FOUND', `No question has the id ${questionId} in this question set.`);
  }

  await questionRepository.update(question, changes);

  return questionJson(question);
}

async function remove(setId, questionId, user) {
  await authorizeSet(setId, user);

  const question = await questionRepository.findBySetAndId(setId, questionId);

  if (!question) {
    throw notFound('QUESTION_NOT_FOUND', `No question has the id ${questionId} in this question set.`);
  }

  await questionRepository.remove(question);
}

module.exports = {
  list,
  create,
  update,
  remove,
};
