const express = require('express');
const structureCtrl = require('../../controllers/kdl/kdlStructureController');
const timeFeeCtrl = require('../../controllers/kdl/kdlTimeFeeController');
const { validate } = require('../../middlewares/validate');
const v = require('../../validators/kdl/kdlConfigValidator');

const router = express.Router();

function mountStructure(basePath, kind, validatorFn) {
  const h = structureCtrl.handlersFor(kind);
  router.get(`/${basePath}`, h.list);
  router.post(`/${basePath}`, validate(validatorFn), h.create);
  router.put(`/${basePath}/:ma`, validate(validatorFn), h.update);
  router.delete(`/${basePath}/:ma`, h.remove);
}

mountStructure('khu-dich-vu', 'khu-dich-vu', v.validateKhuDichVu);
mountStructure('danh-muc-dich-vu', 'danh-muc-dich-vu', v.validateDanhMucDv);
mountStructure('danh-muc-dtq', 'danh-muc-dtq', v.validateDanhMucDtq);

router.get('/khung-gio', timeFeeCtrl.listKhungGio);
router.post('/khung-gio', validate(v.validateKhungGio), timeFeeCtrl.createKhungGio);
router.put('/khung-gio/:kgMa', validate(v.validateKhungGio), timeFeeCtrl.updateKhungGio);
router.delete('/khung-gio/:kgMa', timeFeeCtrl.deleteKhungGio);

router.get('/phi-huy', timeFeeCtrl.listPhiHuy);
router.post('/phi-huy', validate(v.validatePhiHuy), timeFeeCtrl.createPhiHuy);

router.post('/de-xuat-danh-muc', validate(v.validateDeXuatDanhMuc), structureCtrl.deXuat);

module.exports = router;
