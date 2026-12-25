const express = require('express');
const baseCtrl = require('../../controllers/san/sanBaseCatalogController');
const nganhCtrl = require('../../controllers/san/sanNganhChietKhauController');
const { validate } = require('../../middlewares/validate');
const v = require('../../validators/san/sanCatalogValidator');

const router = express.Router();

function mountCatalog(basePath, kind, validatorFn) {
  const h = baseCtrl.handlersFor(kind);
  router.get(basePath, h.list);
  router.post(basePath, validate(validatorFn), h.create);
  router.put(`${basePath}/:ma`, validate(validatorFn), h.update);
  router.delete(`${basePath}/:ma`, h.remove);
}

mountCatalog('/doi-tuong-ve', 'doi_tuong_ve', v.validateDoiTuongVe);
mountCatalog('/ngan-hang', 'ngan_hang', v.validateNganHang);
mountCatalog('/loai-dich-vu', 'loai_dich_vu', v.validateLoaiDichVu);
mountCatalog('/loai-diem-tham-quan', 'loai_diem_tham_quan', v.validateLoaiDiemThamQuan);

router.get('/nganh-dich-vu', nganhCtrl.list);
router.post('/nganh-dich-vu', validate(v.validateNganhDichVu), nganhCtrl.create);
router.put('/nganh-dich-vu/:ma', validate(v.validateNganhDichVu), nganhCtrl.update);
router.delete('/nganh-dich-vu/:ma', nganhCtrl.remove);
router.get('/nganh-dich-vu/:ma/chiec-khau', nganhCtrl.listChietKhau);
router.post('/nganh-dich-vu/:ma/chiec-khau', validate(v.validateChietKhau), nganhCtrl.addChietKhau);

module.exports = router;
