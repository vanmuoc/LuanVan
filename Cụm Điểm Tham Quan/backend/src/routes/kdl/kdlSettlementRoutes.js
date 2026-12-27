const express = require('express');
const ctrl = require('../../controllers/kdl/kdlSettlementController');
const env = require('../../config/env');
const { validate } = require('../../middlewares/validate');
const { validateCreateFeeTicket } = require('../../validators/common/settlementValidator');

const router = express.Router();

router.get('/tat-toan-phi-san', ctrl.overview);
router.post('/tat-toan-phi-san', validate(validateCreateFeeTicket), ctrl.create);
router.delete('/tat-toan-phi-san/:ma', ctrl.cancel);
// Endpoint giả lập SePay chỉ tồn tại ngoài môi trường production.
if (env.NODE_ENV !== 'production') {
  router.post('/tat-toan-phi-san/:ma/gia-lap-sepay', ctrl.devSimulate);
}

module.exports = router;
