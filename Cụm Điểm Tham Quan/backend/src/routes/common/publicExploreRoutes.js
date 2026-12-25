const express = require('express');
const ctrl = require('../../controllers/common/publicExploreController');

const router = express.Router();

router.get('/trang-chu', ctrl.getHome);
router.get('/khu-du-lich', ctrl.getKhuDuLich);
router.get('/khu-du-lich/:slug/san-pham', ctrl.getKdlSanPham);
router.get('/dich-vu', ctrl.getDichVu);
router.get('/diem-tham-quan', ctrl.getDiemThamQuan);

module.exports = router;
