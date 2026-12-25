const express = require('express');
const ctrl = require('../../controllers/san/sanVoucherController');
const { validate } = require('../../middlewares/validate');
const { validateSanVoucher } = require('../../validators/common/voucherValidator');

const router = express.Router();

router.get('/', ctrl.list);
router.post('/', validate(validateSanVoucher), ctrl.create);
router.put('/:ma', validate(validateSanVoucher), ctrl.update);
router.delete('/:ma', ctrl.remove);

module.exports = router;
