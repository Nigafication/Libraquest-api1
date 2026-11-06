const { body, param } = require('express-validator');

const idParam = [param('id').isInt({ min: 1 }).withMessage('id must be a positive whole number').toInt()];
const title = () => body('title').exists().withMessage('title is required').bail().isString().withMessage('title must be text').bail().trim().isLength({ min: 3, max: 80 }).withMessage('title must be 3 to 80 characters long');
const subject = () => body('subject').optional({ values: 'null' }).isString().withMessage('subject must be text').bail().trim().isLength({ max: 50 }).withMessage('subject must be at most 50 characters long');
const description = () => body('description').optional({ values: 'null' }).isString().withMessage('description must be text').bail().trim().isLength({ max: 1000 }).withMessage('description must be at most 1000 characters long');
const gradeLevel = () => body('grade_level').optional({ values: 'null' }).isString().withMessage('grade_level must be text').bail().trim().isLength({ max: 20 }).withMessage('grade_level must be at most 20 characters long');
const isPublic = () => body('is_public').optional().isBoolean({ strict: true }).withMessage('is_public must be true or false').toBoolean();

const createRules = [title(), subject(), description(), gradeLevel(), isPublic()];
const updateRules = [idParam, body('title').optional().isString().withMessage('title must be text').bail().trim().isLength({ min: 3, max: 80 }).withMessage('title must be 3 to 80 characters long'), subject(), description(), gradeLevel(), isPublic()];

module.exports = { idParam, createRules, updateRules };
