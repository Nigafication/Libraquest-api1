const { matchedData } = require('express-validator');
const service = require('../services/question.service');

async function list(req, res) {
  const { setId } = matchedData(req, { locations: ['params'] });
  const options = matchedData(req, { locations: ['query'] });
  const questions = await service.list(setId, req.user, options);

  res.status(200).json(questions);
}

async function create(req, res) {
  const { setId } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });

  const question = await service.create(setId, data, req.user);

  res.status(201).json(question);
}

async function update(req, res) {
  const { setId, questionId } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });

  const question = await service.update(setId, questionId, data, req.user);

  res.status(200).json(question);
}

async function remove(req, res) {
  const { setId, questionId } = matchedData(req, { locations: ['params'] });

  await service.remove(setId, questionId, req.user);

  res.status(204).end();
}

module.exports = {
  list,
  create,
  update,
  remove,
};
