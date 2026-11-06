const { matchedData } = require('express-validator');
const service = require('../services/session.service');
function toJson(session) { return { code: session.join_code, status: session.status, started_at: session.started_at, ended_at: session.ended_at, question_set_id: session.question_set_id }; }
async function create(req, res) { const { question_set_id } = matchedData(req); res.status(201).json(toJson(await service.create(question_set_id, req.user))); }
async function get(req, res) { const { code } = matchedData(req); res.status(200).json(toJson(await service.get(code))); }
async function changeStatus(req, res) { const { code, status } = matchedData(req); res.status(200).json(toJson(await service.changeStatus(code, status, req.user))); }
module.exports = { create, get, changeStatus };
