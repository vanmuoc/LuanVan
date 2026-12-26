const express = require('express');
const ctrl = require('../../controllers/kdl/kdlVoucherController');
const { validate } = require('../../middlewares/validate');
const { createVoucherMediaUploader, withUpload } = require('../../middlewares/upload');
const { validateKdlVoucher } = require('../../validators/common/voucherValidator');

const router = express.Router();
const voucherUp = withUpload(
  createVoucherMediaUploader('vouchers').fields([{ name: 'hinhanh', maxCount: 1 }]),
  { mgg_kdl_hinhanh: 'hinhanh' }
);

router.get('/', ctrl.list);
router.post('/', ...voucherUp, validate(validateKdlVoucher), ctrl.create);
router.put('/:ma', ...voucherUp, validate(validateKdlVoucher), ctrl.update);
router.delete('/:ma', ctrl.remove);

module.exports = router;
