const { matchedData } = require('express-validator');
const service = require('../services/player.service');
function playerJson(player) { return { player_id: player.player_id, nickname: player.nickname, score: player.total_stars, completed: player.completed }; }
function sessionJson(session) { return { code: session.join_code, status: session.status, started_at: session.started_at, ended_at: session.ended_at }; }
async function join(req, res) { const { code, nickname } = matchedData(req); const result = await service.join(code, nickname, req.user); res.status(result.created ? 201 : 200).json({ ...playerJson(result.player), rejoined: !result.created, session: sessionJson(result.session) }); }
async function list(req, res) { const { code } = matchedData(req); const result = await service.list(code); res.status(200).json({ session: sessionJson(result.session), players: result.players.map(playerJson) }); }
module.exports = { join, list };
