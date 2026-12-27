const express = require('express');
const baseCtrl = require('../../controllers/san/sanBaseCatalogController');
const nganhCtrl = require('../../controllers/san/sanNganhChietKhauController');
const { validate } = require('../../middlewares/validate');
const { createCatalogIconUploader, withUpload } = require('../../middlewares/upload');
const v = require('../../validators/san/sanCatalogValidator');

const router = express.Router();
const catalogUp = createCatalogIconUploader('catalogs');
const iconUp = (field) => withUpload(catalogUp.single(field), { [field]: field });

function mountCatalog(basePath, kind, validatorFn, uploadMw = []) {
  const h = baseCtrl.handlersFor(kind);
  router.get(basePath, h.list);
  router.post(basePath, ...uploadMw, validate(validatorFn), h.create);
  router.put(`${basePath}/:ma`, ...uploadMw, validate(validatorFn), h.update);
  router.delete(`${basePath}/:ma`, h.remove);
}

mountCatalog('/doi-tuong-ve', 'doi_tuong_ve', v.validateDoiTuongVe);
mountCatalog('/ngan-hang', 'ngan_hang', v.validateNganHang, iconUp('nhg_logo'));
mountCatalog('/loai-dich-vu', 'loai_dich_vu', v.validateLoaiDichVu, iconUp('ldvkql_icon'));
mountCatalog('/loai-diem-tham-quan', 'loai_diem_tham_quan', v.validateLoaiDiemThamQuan, iconUp('ldtq_icon'));

const ndvUp = iconUp('ndv_icon');
router.get('/nganh-dich-vu', nganhCtrl.list);
router.post('/nganh-dich-vu', ...ndvUp, validate(v.validateNganhDichVu), nganhCtrl.create);
router.put('/nganh-dich-vu/:ma', ...ndvUp, validate(v.validateNganhDichVu), nganhCtrl.update);
router.delete('/nganh-dich-vu/:ma', nganhCtrl.remove);
router.get('/nganh-dich-vu/:ma/chiec-khau', nganhCtrl.listChietKhau);
router.get('/nganh-dich-vu/:ma/chiec-khau/tac-dong', nganhCtrl.previewTacDong);
router.post('/nganh-dich-vu/:ma/chiec-khau', validate(v.validateChietKhau), nganhCtrl.addChietKhau);
router.put('/nganh-dich-vu/:ma/chiec-khau', validate(v.validateChietKhau), nganhCtrl.updateChietKhau);
router.delete('/nganh-dich-vu/:ma/chiec-khau', nganhCtrl.removeChietKhau);

module.exports = router;
