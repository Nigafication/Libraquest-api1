const { matchedData } = require('express-validator');
const service = require('../services/gameplay.service');
const leaderboardService = require('../services/leaderboard.service');

async function getCurrentQuestion(req, res) {
  const { code } = matchedData(req);
  const result = await service.getCurrentQuestion(code, req.user);
  res.status(200).json(result);
}

async function submitAnswer(req, res) {
  const { code, position, answer } = matchedData(req);
  const result = await service.submitAnswer(code, position, answer, req.user);
  res.status(200).json(result);
}

async function getLeaderboard(req, res) {
  const { code } = matchedData(req);
  const result = await leaderboardService.getLeaderboard(code);
  res.status(200).json(result);
}

module.exports = {
  getCurrentQuestion,
  submitAnswer,
  getLeaderboard,
};
