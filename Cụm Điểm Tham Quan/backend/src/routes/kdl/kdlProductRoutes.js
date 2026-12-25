const express = require('express');
const dv = require('../../controllers/kdl/dichVuKdlController');
const dtq = require('../../controllers/kdl/diemThamQuanController');
const { validate } = require('../../middlewares/validate');
const v = require('../../validators/kdl/kdlProductValidator');

const router = express.Router();

function mount(base, c, validateBody) {
  router.get(`/${base}`, c.list);
  router.post(`/${base}`, validate(validateBody), c.create);
  router.get(`/${base}/:ma`, c.detail);
  router.put(`/${base}/:ma`, validate(validateBody), c.update);
  router.delete(`/${base}/:ma`, c.remove);
  router.post(`/${base}/:ma/media`, validate(v.validateMedia), c.addMedia);
  router.delete(`/${base}/:ma/media/anh/:itemMa`, c.removeImage);
  router.delete(`/${base}/:ma/media/video/:itemMa`, c.removeVideo);
  router.get(`/${base}/:ma/gia`, c.listGia);
  router.post(`/${base}/:ma/gia`, validate(v.validateGia), c.addGia);
  router.get(`/${base}/:ma/ton-ngay`, c.listTon);
  router.post(`/${base}/:ma/ton-ngay`, validate(v.validateTonNgay), c.addTon);
  router.post(`/${base}/:ma/gui-duyet`, c.submitForReview);
}

mount('dich-vu', dv, v.validateDichVu);
mount('diem-tham-quan', dtq, v.validateDiemThamQuan);

module.exports = router;
