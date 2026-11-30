const { body, param } = require('express-validator');

const codeParam = param('code')
  .matches(/^[1-9][0-9]{5}$/)
  .withMessage('the join code must be six digits');

const positionParam = param('position')
  .isInt({ min: 1, max: 10 })
  .withMessage('position must be a whole number from 1 to 10')
  .toInt();

const answer = body('answer')
  .exists()
  .withMessage('answer is required')
  .bail()
  .isIn(['A', 'B', 'C', 'D'])
  .withMessage('answer must be A, B, C, or D');

module.exports = {
  answerRules: [codeParam, positionParam, answer],
};
