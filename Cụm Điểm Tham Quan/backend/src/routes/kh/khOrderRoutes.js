const express = require('express');
const ctrl = require('../../controllers/kh/khOrderController');
const env = require('../../config/env');
const { validate } = require('../../middlewares/validate');
const { validatePreview, validateCheckout } = require('../../validators/kh/khCheckoutValidator');
const { validateCancel } = require('../../validators/kh/khCancelOrderValidator');

const router = express.Router();

router.post('/xem-truoc', validate(validatePreview), ctrl.preview);
router.post('/', validate(validateCheckout), ctrl.checkout);
router.get('/', ctrl.list);
router.get('/:hdToken/xem-truoc-phi-huy', ctrl.previewCancel);
router.post('/:hdToken/huy', validate(validateCancel), ctrl.cancel);
router.post('/:hdToken/huy-giu-cho', ctrl.cancelHold);
router.get('/:hdToken', ctrl.detail);
// Endpoint giả lập SePay chỉ tồn tại ngoài môi trường production.
if (env.NODE_ENV !== 'production') router.post('/dev-simulate-sepay', ctrl.devSimulateSePay);

module.exports = router;
