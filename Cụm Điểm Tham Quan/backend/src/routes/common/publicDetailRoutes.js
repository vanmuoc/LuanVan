const express = require('express');
const ctrl = require('../../controllers/common/publicDetailController');

const router = express.Router();

router.get('/khu-du-lich/:slug', ctrl.khuDuLich);
router.get('/dich-vu/:slug', ctrl.dichVu);
router.get('/diem-tham-quan/:slug', ctrl.diemThamQuan);

module.exports = router;
