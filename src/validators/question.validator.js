const { body, param } = require('express-validator');

const setIdParam = param('setId')
  .isInt({ min: 1 })
  .withMessage('setId must be a positive whole number')
  .toInt();

const questionIdParam = param('questionId')
  .isInt({ min: 1 })
  .withMessage('questionId must be a positive whole number')
  .toInt();

const questionText = () => body('question_text')
  .exists()
  .withMessage('question_text is required')
  .bail()
  .isString()
  .withMessage('question_text must be text')
  .bail()
  .trim()
  .notEmpty()
  .withMessage('question_text cannot be empty')
  .bail()
  .isLength({ max: 2000 })
  .withMessage('question_text must be at most 2000 characters long');

const option = (field) => body(field)
  .exists()
  .withMessage(`${field} is required`)
  .bail()
  .isString()
  .withMessage(`${field} must be text`)
  .bail()
  .trim()
  .notEmpty()
  .withMessage(`${field} cannot be empty`)
  .bail()
  .isLength({ max: 255 })
  .withMessage(`${field} must be at most 255 characters long`);

const correctOption = () => body('correct_option')
  .exists()
  .withMessage('correct_option is required')
  .bail()
  .isIn(['A', 'B', 'C', 'D'])
  .withMessage('correct_option must be A, B, C, or D');

const createRules = [
  setIdParam,
  questionText(),
  option('option_a'),
  option('option_b'),
  option('option_c'),
  option('option_d'),
  correctOption(),
];

const updateRules = [
  setIdParam,
  questionIdParam,
  questionText().optional(),
  option('option_a').optional(),
  option('option_b').optional(),
  option('option_c').optional(),
  option('option_d').optional(),
  correctOption().optional(),
];

module.exports = {
  setIdParam,
  questionIdParam,
  createRules,
  updateRules,
};
