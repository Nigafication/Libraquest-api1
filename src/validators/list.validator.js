// Shared rules for pagination, sorting, and search on list endpoints.
const { query } = require('express-validator');

const pageRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a whole number from 1').toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit must be 1 to 50').toInt(),
];

function sortRules(columns) {
  return [
    query('sort').optional().isIn(columns).withMessage(`sort must be one of: ${columns.join(', ')}`),
    query('order').optional().isIn(['asc', 'desc']).withMessage('order must be asc or desc'),
  ];
}

const searchRules = [
  query('q').optional().isString().trim().isLength({ max: 100 })
    .withMessage('q must be a search string up to 100 characters'),
];

module.exports = { pageRules, sortRules, searchRules };
