const { body, param } = require('express-validator');

const codeParam = param('code').matches(/^[1-9][0-9]{5}$/).withMessage('the join code must be six digits');
const setId = body('question_set_id').exists().withMessage('question_set_id is required').bail().isInt({ min: 1 }).withMessage('question_set_id must be a positive whole number').toInt();
const status = body('status').isIn(['RUNNING', 'CLOSED']).withMessage('status must be RUNNING or CLOSED');
const nickname = body('nickname').exists().withMessage('nickname is required').bail().isString().withMessage('nickname must be text').bail().trim().isLength({ min: 2, max: 20 }).withMessage('nickname must be 2 to 20 characters long');

module.exports = {
  codeParam: [codeParam],
  createRules: [setId],
  statusRules: [codeParam, status],
  joinRules: [codeParam, nickname],
};
