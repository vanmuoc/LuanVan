const express = require('express');
const ctrl = require('../../controllers/san/sanSubsidyController');
const env = require('../../config/env');
const { validate } = require('../../middlewares/validate');
const { validateCreateSubsidy } = require('../../validators/common/settlementValidator');

const router = express.Router();

router.get('/tro-gia-kdl', ctrl.overview);
router.post('/tro-gia-kdl', validate(validateCreateSubsidy), ctrl.create);
router.delete('/tro-gia-kdl/:ma', ctrl.cancel);
// Endpoint giả lập SePay chỉ tồn tại ngoài môi trường production.
if (env.NODE_ENV !== 'production') {
  router.post('/tro-gia-kdl/:ma/gia-lap-sepay', ctrl.devSimulate);
}

module.exports = router;
