const db = require('../../config/db');

// Mỗi lịch trình chỉ có tối đa 1 hóa đơn (UNIQUE lt_ma) và hóa đơn không xóa cứng được.
const existsByItinerary = async (ltMa, client = db) => (await client.query(
  'SELECT 1 FROM hoadonkhudulich WHERE lt_ma = $1 LIMIT 1',
  [ltMa]
)).rows.length > 0;

const insertParent = async (data, client = db) => (await client.query(
  `INSERT INTO hoadonkhudulich
     (hd_kdl_ma, hd_kdl_thoidiemlap, hd_kdl_ghichu, hd_kdl_tongtiendichvu,
      hd_kdl_tongtiendiemthamquan, hd_kdl_tongtienchieckhaudv, hd_kdl_tongtienchieckhaudtq,
      hd_kdl_tongtienphuphi, hd_kdl_tongtiengiamkdl, hd_kdl_tongtiengiamsan,
      hd_kdl_tongtienthanhtoan, lt_ma, kh_ma, mgg_san_ma, pttt_ma)
   VALUES ($1, NOW(), $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
   RETURNING *`,
  [data.hd_kdl_ma, data.hd_kdl_ghichu, data.hd_kdl_tongtiendichvu, data.hd_kdl_tongtiendiemthamquan,
    data.hd_kdl_tongtienchieckhaudv, data.hd_kdl_tongtienchieckhaudtq, data.hd_kdl_tongtienphuphi,
    data.hd_kdl_tongtiengiamkdl, data.hd_kdl_tongtiengiamsan, data.hd_kdl_tongtienthanhtoan,
    data.lt_ma, data.kh_ma, data.mgg_san_ma, data.pttt_ma]
)).rows[0];

const insertSub = (data, client = db) => client.query(
  `INSERT INTO hoadonkdltheokdl
     (hd_kdl_ma, kdl_ma, hdtkdl_madoisoat, hdtkdl_tongtiendichvu, hdtkdl_tongtiendiemthamquan,
      hdtkdl_tongtienchieckhaudv, hdtkdl_tongtienchieckhaudtq, hdtkdl_tongtienphuphi,
      hdtkdl_tongtiengiamkdl, hdtkdl_tongtiengiamsan, hdtkdl_tongtienthanhtoan,
      hdtkdl_tienkdlthucnhan, hdtkdl_ghichu, mgg_kdl_ma)
   VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
  [data.hd_kdl_ma, data.kdl_ma, data.hdtkdl_madoisoat, data.hdtkdl_tongtiendichvu,
    data.hdtkdl_tongtiendiemthamquan, data.hdtkdl_tongtienchieckhaudv,
    data.hdtkdl_tongtienchieckhaudtq, data.hdtkdl_tongtienphuphi, data.hdtkdl_tongtiengiamkdl,
    data.hdtkdl_tongtiengiamsan, data.hdtkdl_tongtienthanhtoan, data.hdtkdl_tienkdlthucnhan,
    data.hdtkdl_ghichu, data.mgg_kdl_ma]
);

const insertParentStatus = (hdMa, ttdMa, thoidiem, ghichu, client = db) => client.query(
  `INSERT INTO chitiettrangthai_hdkdl (cttt_hdkdl_thoidiem, cttt_hdkdl_ghichu, hd_kdl_ma, ttd_ma)
   VALUES ($1, $2, $3, $4)`,
  [thoidiem, ghichu, hdMa, ttdMa]
);

const insertSubStatus = (hdMa, kdlMa, ttdMa, thoidiem, ghichu, client = db) => client.query(
  `INSERT INTO chitiettrangthai_hdkdl_theokdl
     (cttt_hdkdl_kdl_thoidiem, cttt_hdkdl_kdl_ghichu, hd_kdl_ma, kdl_ma, ttd_ma)
   VALUES ($1, $2, $3, $4, $5)`,
  [thoidiem, ghichu, hdMa, kdlMa, ttdMa]
);

const listIssueLines = async (hdMa, kdlMa, client = db) => (await client.query(
  `SELECT 'dich-vu' AS loai, c.lt_ma, c.dtv_ma, c.dvkdl_ma AS ma, c.kgpvkdl_ma,
          c.ctlt_dvkdl_thoidiemdukien AS thoidiem, c.ctlt_dvkdl_soluong AS soluong
   FROM chitietlichtrinh_dvkdl c
   JOIN hoadonkhudulich h ON h.lt_ma = c.lt_ma
   JOIN dichvu_kdl dv ON dv.dvkdl_ma = c.dvkdl_ma
   JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
   WHERE h.hd_kdl_ma = $1 AND dm.kdl_ma = $2
   UNION ALL
   SELECT 'diem-tham-quan', c.lt_ma, c.dtv_ma, c.dtq_ma, c.kgpvkdl_ma,
          c.ctlt_dtq_thoidiemdukien, c.ctlt_dtq_soluong
   FROM chitietlichtrinh_dtq c
   JOIN hoadonkhudulich h ON h.lt_ma = c.lt_ma
   JOIN diem_tham_quan dtq ON dtq.dtq_ma = c.dtq_ma
   JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
   WHERE h.hd_kdl_ma = $1 AND dm.kdl_ma = $2
   ORDER BY thoidiem`,
  [hdMa, kdlMa]
)).rows;

const insertVeDv = (data, client = db) => client.query(
  `INSERT INTO ve_dv_kdl
     (ve_dv_kdl_ma, dtv_ma, dvkdl_ma, lt_ma, kgpvkdl_ma, ctlt_dvkdl_thoidiemdukien)
   VALUES ($1, $2, $3, $4, $5, $6::timestamptz)`,
  [data.ve_ma, data.dtv_ma, data.ma, data.lt_ma, data.kgpvkdl_ma, data.thoidiem]
);

const insertVeDtq = (data, client = db) => client.query(
  `INSERT INTO ve_dtq_kdl
     (ve_dtq_kdl_ma, dtv_ma, dtq_ma, lt_ma, kgpvkdl_ma, ctlt_dtq_thoidiemdukien)
   VALUES ($1, $2, $3, $4, $5, $6::timestamptz)`,
  [data.ve_ma, data.dtv_ma, data.ma, data.lt_ma, data.kgpvkdl_ma, data.thoidiem]
);

module.exports = {
  existsByItinerary,
  insertParent,
  insertSub,
  insertParentStatus,
  insertSubStatus,
  listIssueLines,
  insertVeDv,
  insertVeDtq,
};
