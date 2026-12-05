const { matchedData } = require('express-validator');
const fs = require('fs/promises');
const path = require('path');
const service = require('../services/question-set.service');

function questionToJson(question) {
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

function toJson(row) {
  const result = {
    id: row.set_id,
    title: row.title,
    subject: row.subject,
    description: row.description,
    grade_level: row.grade_level,
    is_public: row.is_public,
    cover_image: row.cover_image,
    host_id: row.host_id,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };

  if (Array.isArray(row.Questions)) {
    result.questions = row.Questions.map(questionToJson);
  }

  return result;
}

async function list(req, res) {
  const query = matchedData(req, { locations: ['query'] });
  const result = await service.list(req.user, query);

  res.status(200).json({
    data: result.data.map(toJson),
    meta: result.meta,
  });
}

async function get(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const query = matchedData(req, { locations: ['query'] });
  const options = { includeQuestions: query.include === 'questions' };

  res.status(200).json(toJson(await service.get(id, req.user, options)));
}

async function create(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  res.status(201).json(toJson(await service.create(data, req.user)));
}

async function update(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const { id } = matchedData(req, { locations: ['params'] });
  res.status(200).json(toJson(await service.update(id, data, req.user)));
}

async function authorizeCoverUpload(req, res, next) {
  try {
    const { id } = matchedData(req);
    req.questionSet = await service.authorizeCoverUpload(id, req.user);
    next();
  } catch (error) {
    next(error);
  }
}

async function uploadCover(req, res, next) {
  const filename = req.file.filename;
  const coverImage = `/uploads/covers/${filename}`;

  try {
    const updated = await service.updateCover(req.questionSet, coverImage);
    res.status(200).json(toJson(updated));
  } catch (error) {
    try {
      await fs.unlink(path.join(__dirname, '..', '..', 'uploads', 'covers', filename));
    } catch (cleanupError) {
      if (cleanupError.code !== 'ENOENT') console.error(cleanupError);
    }
    next(error);
  }
}

async function remove(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  await service.remove(id, req.user);
  res.status(204).end();
}

module.exports = { list, get, create, update, remove, authorizeCoverUpload, uploadCover };
