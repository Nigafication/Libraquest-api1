const { matchedData } = require('express-validator');
const service = require('../services/question-set.service');

function toJson(row) {
  return {
    id: row.set_id,
    title: row.title,
    subject: row.subject,
    description: row.description,
    grade_level: row.grade_level,
    is_public: row.is_public,
    host_id: row.host_id,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}
async function list(req, res) { res.status(200).json((await service.list(req.user)).map(toJson)); }
async function get(req, res) { const { id } = matchedData(req); res.status(200).json(toJson(await service.get(id, req.user))); }
async function create(req, res) { const data = matchedData(req, { locations: ['body'] }); res.status(201).json(toJson(await service.create(data, req.user))); }
async function update(req, res) { const data = matchedData(req, { locations: ['body'] }); const { id } = matchedData(req); res.status(200).json(toJson(await service.update(id, data, req.user))); }
async function remove(req, res) { const { id } = matchedData(req); await service.remove(id, req.user); res.status(204).end(); }

module.exports = { list, get, create, update, remove };
