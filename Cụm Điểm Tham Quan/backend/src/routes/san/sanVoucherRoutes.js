const express = require('express');
const ctrl = require('../../controllers/san/sanVoucherController');
const { validate } = require('../../middlewares/validate');
const { createVoucherMediaUploader, withUpload } = require('../../middlewares/upload');
const { validateSanVoucher } = require('../../validators/common/voucherValidator');

const router = express.Router();
const voucherUp = withUpload(
  createVoucherMediaUploader('vouchers').fields([
    { name: 'hinhanh', maxCount: 1 },
    { name: 'video', maxCount: 1 },
  ]),
  { mgg_san_hinhanh: 'hinhanh', mgg_san_video: 'video' }
);

router.get('/', ctrl.list);
router.post('/', ...voucherUp, validate(validateSanVoucher), ctrl.create);
router.put('/:ma', ...voucherUp, validate(validateSanVoucher), ctrl.update);
router.delete('/:ma', ctrl.remove);

module.exports = router;
