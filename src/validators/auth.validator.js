const { body } = require('express-validator');

const registerSchoolId = () =>
  body('school_id')
    .exists()
    .withMessage('school_id is required')
    .bail()
    .isString()
    .withMessage('school_id must be text')
    .bail()
    .trim()
    .matches(/^\d{4}-\d{4}$/)
    .withMessage('school_id must use the format 0000-0000');

const loginSchoolId = () =>
  body('school_id')
    .exists()
    .withMessage('school_id is required')
    .bail()
    .isString()
    .withMessage('school_id must be text')
    .bail()
    .trim()
    .matches(/^(SOR-\d{4}|\d{4}-\d{4}|ADMIN[A-Za-z0-9_-]{1,20})$/)
    .withMessage('school_id must use a valid school ID format');

const password = () =>
  body('password')
    .exists()
    .withMessage('password is required')
    .bail()
    .isString()
    .withMessage('password must be text')
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage('password must be 8 to 72 characters long')
    .bail()
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('password must not exceed 72 bytes when encoded as UTF-8')
    .bail()
    .matches(/^(?=.*[A-Za-z])(?=.*\d)/)
    .withMessage('password must contain at least one letter and one number');

const registerRules = [
  registerSchoolId(),

  body('full_name')
    .exists()
    .withMessage('full_name is required')
    .bail()
    .isString()
    .withMessage('full_name must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('full_name must be 2 to 100 characters long'),

  body('email')
    .exists()
    .withMessage('email is required')
    .bail()
    .isEmail()
    .withMessage('email must be a valid email address')
    .bail()
    .normalizeEmail()
    .isLength({ max: 150 })
    .withMessage('email must be at most 150 characters long'),

  password(),
];

const loginRules = [
  loginSchoolId(),

  body('password')
    .exists()
    .withMessage('password is required')
    .bail()
    .isString()
    .withMessage('password must be text'),
];

module.exports = {
  registerRules,
  loginRules,
};
