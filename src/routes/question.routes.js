const { Router } = require('express');
const controller = require('../controllers/question.controller');
const rules = require('../validators/question.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');

const router = Router({ mergeParams: true });

router.use(requireUser('HOST', 'ADMIN'));

router.get(
  '/',
  rules.setIdParam,
  validate,
  controller.list
);

router.post(
  '/',
  rules.createRules,
  validate,
  controller.create
);

router.patch(
  '/:questionId',
  rules.updateRules,
  validate,
  controller.update
);

router.delete(
  '/:questionId',
  [rules.setIdParam, rules.questionIdParam],
  validate,
  controller.remove
);

module.exports = router;
