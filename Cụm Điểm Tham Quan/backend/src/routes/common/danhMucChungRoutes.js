const express = require('express');
const ctrl = require('../../controllers/common/danhMucChungController');

const router = express.Router();

router.get('/bootstrap', ctrl.getBootstrap);
router.get('/tinh', ctrl.getTinh);
router.get('/xa', ctrl.getXa);
router.get('/ngan-hang', ctrl.getNganHang);
router.get('/doi-tuong-ve', ctrl.getDoiTuongVe);
router.get('/loai-dich-vu', ctrl.getLoaiDichVu);
router.get('/loai-diem-tham-quan', ctrl.getLoaiDiemThamQuan);
router.get('/nganh-dich-vu', ctrl.getNganhDichVu);
router.get('/phuong-thuc-thanh-toan', ctrl.getPhuongThucThanhToan);

module.exports = router;
