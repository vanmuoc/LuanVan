const db = require('../../config/db');

const q = (sql, params, client = db) => client.query(sql, params);

const restoreDvStock = (row, client = db) => q(
  `UPDATE dvkdl_tonngay SET dvkdlton_soluongton = dvkdlton_soluongton + $5
   WHERE dvkdl_ma = $1 AND dtv_ma = $2 AND kgpvkdl_ma = $3 AND dvkdlton_ngay = $4::date`,
  [row.ma, row.dtv_ma, row.kgpvkdl_ma, row.ngay, row.soluong], client
);

const restoreDtqStock = (row, client = db) => q(
  `UPDATE dtq_tonngay SET dtqton_soluongton = dtqton_soluongton + $5
   WHERE dtq_ma = $1 AND dtv_ma = $2 AND kgpvkdl_ma = $3 AND dtqton_ngay = $4::date`,
  [row.ma, row.dtv_ma, row.kgpvkdl_ma, row.ngay, row.soluong], client
);

const refundVoucherKdl = (ma, client = db) => q(
  'UPDATE magiamgiakhudulich SET mgg_kdl_soluongconlai = mgg_kdl_soluongconlai + 1 WHERE mgg_kdl_ma = $1',
  [ma], client
);

const refundVoucherSan = (ma, client = db) => q(
  'UPDATE magiamgiasan SET mgg_san_soluongconlai = mgg_san_soluongconlai + 1 WHERE mgg_san_ma = $1',
  [ma], client
);

// Vô hiệu hóa vé điện tử đã sinh của phần đơn bị hủy (bảng vé không có cột trạng thái).
const deleteTickets = async (ltMa, kdlMa, client = db) => {
  await q(
    `DELETE FROM ve_dv_kdl v USING dichvu_kdl dv, danhmucdv_kdl dm
     WHERE v.dvkdl_ma = dv.dvkdl_ma AND dv.dmdvkdl_ma = dm.dmdvkdl_ma
       AND v.lt_ma = $1 AND dm.kdl_ma = $2`,
    [ltMa, kdlMa], client
  );
  await q(
    `DELETE FROM ve_dtq_kdl v USING diem_tham_quan dtq, danhmucdiemthamquan dm
     WHERE v.dtq_ma = dtq.dtq_ma AND dtq.dmdtq_ma = dm.dmdtq_ma
       AND v.lt_ma = $1 AND dm.kdl_ma = $2`,
    [ltMa, kdlMa], client
  );
};

const insertFee = (data, client = db) => q(
  `INSERT INTO phuphi_hdkdl (pphdkdl_ma, pphdkdl_ten, pphdkdl_mota, pphdkdl_sotien, hd_kdl_ma, kdl_ma)
   VALUES ($1, $2, $3, $4, $5, $6)`,
  [data.ma, data.ten, data.mota, data.sotien, data.hd_kdl_ma, data.kdl_ma], client
);

// Giữ nguyên hdtkdl_tongtienthanhtoan gốc (vết đối soát SePay); đơn hủy không trả giá Voucher Sàn.
const updateSubCancelled = (data, client = db) => q(
  `UPDATE hoadonkdltheokdl
   SET hdtkdl_tongtienphuphi = $3, hdtkdl_tienkdlthucnhan = $4, hdtkdl_tongtiengiamsan = 0
   WHERE hd_kdl_ma = $1 AND kdl_ma = $2`,
  [data.hd_kdl_ma, data.kdl_ma, data.phu_phi, data.thuc_nhan], client
);

// Các cột tổng của đơn cha luôn bằng SUM(...) của các dòng con.
const recalcParent = (hdMa, client = db) => q(
  `UPDATE hoadonkhudulich h SET
     hd_kdl_tongtiendichvu = s.tong_dv, hd_kdl_tongtiendiemthamquan = s.tong_dtq,
     hd_kdl_tongtienchieckhaudv = s.tong_ck_dv, hd_kdl_tongtienchieckhaudtq = s.tong_ck_dtq,
     hd_kdl_tongtienphuphi = s.tong_phu_phi, hd_kdl_tongtiengiamkdl = s.tong_giam_kdl,
     hd_kdl_tongtiengiamsan = s.tong_giam_san, hd_kdl_tongtienthanhtoan = s.tong_thanh_toan
   FROM (
     SELECT COALESCE(SUM(hdtkdl_tongtiendichvu), 0) AS tong_dv,
            COALESCE(SUM(hdtkdl_tongtiendiemthamquan), 0) AS tong_dtq,
            COALESCE(SUM(hdtkdl_tongtienchieckhaudv), 0) AS tong_ck_dv,
            COALESCE(SUM(hdtkdl_tongtienchieckhaudtq), 0) AS tong_ck_dtq,
            COALESCE(SUM(hdtkdl_tongtienphuphi), 0) AS tong_phu_phi,
            COALESCE(SUM(hdtkdl_tongtiengiamkdl), 0) AS tong_giam_kdl,
            COALESCE(SUM(hdtkdl_tongtiengiamsan), 0) AS tong_giam_san,
            COALESCE(SUM(hdtkdl_tongtienthanhtoan), 0) AS tong_thanh_toan
     FROM hoadonkdltheokdl WHERE hd_kdl_ma = $1
   ) s
   WHERE h.hd_kdl_ma = $1`,
  [hdMa], client
);

const insertRefund = (data, client = db) => q(
  `INSERT INTO hoantien_kdl (ht_kdl_ma, ht_kdl_ten, ht_kdl_mota, ht_kdl_sotienhoan,
     ht_kdl_nguoichuyen, ht_kdl_thoidiemlap, ht_kdl_trangthai, ht_kdl_trangthaihoantien,
     hd_kdl_ma, kdl_ma, kh_ma, nhg_ma, ttnt_kh_sotaikhoan, ycxlsc_kdl_ma)
   VALUES ($1, $2, $3, $4, 'KDL', NOW(), 'CHO_CHUYEN_TIEN', FALSE, $5, $6, $7, $8, $9, NULL)`,
  [data.ma, data.ten, data.mota, data.sotien, data.hd_kdl_ma, data.kdl_ma,
    data.kh_ma, data.nhg_ma, data.ttnt_kh_sotaikhoan], client
);

const insertCloneItinerary = async (data, client = db) => {
  await q(
    `INSERT INTO lichtrinh (lt_ma, lt_ten, lt_mota, lt_ngaybatdau, lt_ngayketthuc,
        lt_thoidiemtao, lt_thoidiemcapnhat, lt_dadat, kh_ma)
     VALUES ($1, $2, $3, $4, $5, NOW(), NOW(), FALSE, $6)`,
    [data.lt_ma, data.lt_ten, data.lt_mota, data.lt_ngaybatdau, data.lt_ngayketthuc, data.kh_ma], client
  );
  await q(
    `INSERT INTO chitietlichtrinh_dvkdl (dtv_ma, dvkdl_ma, lt_ma, kgpvkdl_ma,
        ctlt_dvkdl_thoidiemdukien, ctlt_dvkdl_soluong, ctlt_dvkdl_dongia,
        ctlt_dvkdl_thanhtien, ctlt_dvkdl_tongtienchieckhau, ctlt_dvkdl_ghichu)
     SELECT dtv_ma, dvkdl_ma, $2, kgpvkdl_ma, ctlt_dvkdl_thoidiemdukien, ctlt_dvkdl_soluong,
            ctlt_dvkdl_dongia, ctlt_dvkdl_thanhtien, ctlt_dvkdl_tongtienchieckhau, ctlt_dvkdl_ghichu
     FROM chitietlichtrinh_dvkdl WHERE lt_ma = $1`,
    [data.lt_ma_goc, data.lt_ma], client
  );
  await q(
    `INSERT INTO chitietlichtrinh_dtq (dtq_ma, dtv_ma, lt_ma, kgpvkdl_ma,
        ctlt_dtq_thoidiemdukien, ctlt_dtq_soluong, ctlt_dtq_dongia,
        ctlt_dtq_thanhtien, ctlt_dtq_tongtienchieckhau, ctlt_dtq_ghichu)
     SELECT dtq_ma, dtv_ma, $2, kgpvkdl_ma, ctlt_dtq_thoidiemdukien, ctlt_dtq_soluong,
            ctlt_dtq_dongia, ctlt_dtq_thanhtien, ctlt_dtq_tongtienchieckhau, ctlt_dtq_ghichu
     FROM chitietlichtrinh_dtq WHERE lt_ma = $1`,
    [data.lt_ma_goc, data.lt_ma], client
  );
};

module.exports = {
  restoreDvStock,
  restoreDtqStock,
  refundVoucherKdl,
  refundVoucherSan,
  deleteTickets,
  insertFee,
  updateSubCancelled,
  recalcParent,
  insertRefund,
  insertCloneItinerary,
};
