const express = require('express');
const ctrl = require('../../controllers/kdl/kdlVoucherController');
const { validate } = require('../../middlewares/validate');
const { validateKdlVoucher } = require('../../validators/common/voucherValidator');

const router = express.Router();

router.get('/', ctrl.list);
router.post('/', validate(validateKdlVoucher), ctrl.create);
router.put('/:ma', validate(validateKdlVoucher), ctrl.update);
router.delete('/:ma', ctrl.remove);

module.exports = router;
