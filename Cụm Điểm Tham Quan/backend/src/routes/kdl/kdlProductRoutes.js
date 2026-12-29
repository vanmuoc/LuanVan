const express = require('express');
const dv = require('../../controllers/kdl/dichVuKdlController');
const dtq = require('../../controllers/kdl/diemThamQuanController');
const { validate } = require('../../middlewares/validate');
const { createProductMediaUploader, withUpload } = require('../../middlewares/upload');
const v = require('../../validators/kdl/kdlProductValidator');

const router = express.Router();
const productUp = withUpload(
  createProductMediaUploader('products').fields([
    { name: 'images', maxCount: 20 },
    { name: 'videos', maxCount: 10 },
  ])
);

function mount(base, c, validateBody) {
  router.get(`/${base}`, c.list);
  router.post(`/${base}`, ...productUp, validate(validateBody), c.create);
  router.get(`/${base}/:ma`, c.detail);
  router.put(`/${base}/:ma`, ...productUp, validate(validateBody), c.update);
  router.delete(`/${base}/:ma`, c.remove);
  router.post(`/${base}/:ma/media`, ...productUp, c.addMedia);
  router.delete(`/${base}/:ma/media/anh/:itemMa`, c.removeImage);
  router.delete(`/${base}/:ma/media/video/:itemMa`, c.removeVideo);
  router.get(`/${base}/:ma/gia`, c.listGia);
  router.post(`/${base}/:ma/gia`, validate(v.validateGia), c.addGia);
  router.put(`/${base}/:ma/khung-gio`, validate(v.validateKhungGioAssignment), c.updateKhungGio);
  router.put(`/${base}/:ma/so-ve-toi-da`, validate(v.validateSoVeToiDa), c.updateSoVeToiDa);
  router.get(`/${base}/:ma/ton-ngay`, c.listTon);
  router.post(`/${base}/:ma/ton-ngay`, validate(v.validateTonNgay), c.addTon);
  router.post(`/${base}/:ma/gui-duyet`, c.submitForReview);
}

mount('dich-vu', dv, v.validateDichVu);
mount('diem-tham-quan', dtq, v.validateDiemThamQuan);

module.exports = router;
