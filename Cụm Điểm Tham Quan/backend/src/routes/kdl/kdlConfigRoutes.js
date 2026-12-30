const express = require('express');
const structureCtrl = require('../../controllers/kdl/kdlStructureController');
const timeFeeCtrl = require('../../controllers/kdl/kdlTimeFeeController');
const readinessCtrl = require('../../controllers/kdl/kdlProductReadinessController');
const { validate } = require('../../middlewares/validate');
const { createCatalogIconUploader, createNotificationUploader, withUpload } = require('../../middlewares/upload');
const v = require('../../validators/kdl/kdlConfigValidator');

const router = express.Router();
const iconUp = (field) => withUpload(createCatalogIconUploader('catalogs').single(field), { [field]: field });
const notifyUp = withUpload(
  createNotificationUploader('notifications').fields([{ name: 'images', maxCount: 6 }, { name: 'files', maxCount: 5 }])
);

router.get('/dieu-kien-san-pham', readinessCtrl.get);

function mountStructure(basePath, kind, validatorFn, uploadMw = []) {
  const h = structureCtrl.handlersFor(kind);
  router.get(`/${basePath}`, h.list);
  router.post(`/${basePath}`, ...uploadMw, validate(validatorFn), h.create);
  router.put(`/${basePath}/:ma`, ...uploadMw, validate(validatorFn), h.update);
  router.delete(`/${basePath}/:ma`, h.remove);
}

mountStructure('khu-dich-vu', 'khu-dich-vu', v.validateKhuDichVu);
mountStructure('danh-muc-dich-vu', 'danh-muc-dich-vu', v.validateDanhMucDv, iconUp('dmdvkdl_icon'));
mountStructure('danh-muc-dtq', 'danh-muc-dtq', v.validateDanhMucDtq, iconUp('dmdtq_icon'));

router.get('/khung-gio', timeFeeCtrl.listKhungGio);
router.post('/khung-gio', validate(v.validateCreateKhungGio), timeFeeCtrl.createKhungGio);
router.put('/khung-gio/:kgMa', validate(v.validateKhungGio), timeFeeCtrl.updateKhungGio);
router.delete('/khung-gio/:kgMa', timeFeeCtrl.deleteKhungGio);

router.get('/phi-huy', timeFeeCtrl.listPhiHuy);
router.post('/phi-huy', validate(v.validatePhiHuy), timeFeeCtrl.createPhiHuy);

router.post('/de-xuat-danh-muc', ...notifyUp, validate(v.validateDeXuatDanhMuc), structureCtrl.deXuat);

module.exports = router;
