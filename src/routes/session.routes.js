const { Router } = require('express');
const sessionController = require('../controllers/session.controller');
const playerController = require('../controllers/player.controller');
const gameplayController = require('../controllers/gameplay.controller');
const gameplayRules = require('../validators/gameplay.validator');
const rules = require('../validators/session.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');

const router = Router();
router.post('/', requireUser('HOST', 'ADMIN'), rules.createRules, validate, sessionController.create);
router.get('/:code', rules.codeParam, validate, sessionController.get);
router.patch('/:code', requireUser('HOST', 'ADMIN'), rules.statusRules, validate, sessionController.changeStatus);
router.post('/:code/players', requireUser(), rules.joinRules, validate, playerController.join);
router.get('/:code/players', rules.codeParam, validate, playerController.list);
router.get('/:code/leaderboard', rules.codeParam, validate, gameplayController.getLeaderboard);
router.get('/:code/questions/current', requireUser(), rules.codeParam, validate, gameplayController.getCurrentQuestion);
router.post('/:code/questions/:position/answer', requireUser(), gameplayRules.answerRules, validate, gameplayController.submitAnswer);
module.exports = router;
