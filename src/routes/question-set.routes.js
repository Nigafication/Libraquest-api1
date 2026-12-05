const { Router } = require('express');
const controller = require('../controllers/question-set.controller');
const rules = require('../validators/question-set.validator');
const { pageRules, sortRules, searchRules } = require('../validators/list.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');
const uploadCover = require('../middlewares/upload-cover');

const router = Router();

router.use(requireUser('HOST', 'ADMIN'));

router.use('/:setId/questions', require('./question.routes'));

router.get(
  '/',
  [
    ...pageRules,
    ...searchRules,
    ...sortRules(['set_id', 'title', 'subject', 'grade_level', 'createdAt']),
  ],
  validate,
  controller.list
);

router.post('/', rules.createRules, validate, controller.create);

router.get('/:id', [...rules.idParam, ...rules.includeRules], validate, controller.get);
router.patch('/:id', rules.updateRules, validate, controller.update);
router.post(
  '/:id/cover',
  rules.idParam,
  validate,
  controller.authorizeCoverUpload,
  uploadCover,
  controller.uploadCover
);
router.delete('/:id', rules.idParam, validate, controller.remove);

module.exports = router;
