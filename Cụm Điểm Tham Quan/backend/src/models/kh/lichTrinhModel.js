const db = require('../../config/db');

// NC-04: trả cả lịch trình đang giữ chỗ (lt_dadat = TRUE) nếu còn đơn chờ thanh toán trong hạn.
const listOpen = async (khMa, expireSeconds = null) => (await db.query(
  `SELECT lt.lt_ma, lt.lt_ten, lt.lt_mota, lt.lt_ngaybatdau, lt.lt_ngayketthuc,
          lt.lt_thoidiemtao, lt.lt_thoidiemcapnhat, lt.lt_dadat,
          h.hd_kdl_ma AS giu_cho_hd_ma, h.hd_kdl_thoidiemlap AS giu_cho_thoidiemlap
   FROM lichtrinh lt
   LEFT JOIN LATERAL (
     SELECT hd.hd_kdl_ma, hd.hd_kdl_thoidiemlap
     FROM hoadonkhudulich hd
     JOIN LATERAL (
       SELECT c.ttd_ma FROM chitiettrangthai_hdkdl c
       WHERE c.hd_kdl_ma = hd.hd_kdl_ma ORDER BY c.cttt_hdkdl_thoidiem DESC LIMIT 1
     ) t ON TRUE
     WHERE hd.lt_ma = lt.lt_ma AND t.ttd_ma = 'CHO_THANH_TOAN'
       AND ($2::int IS NULL OR hd.hd_kdl_thoidiemlap >= NOW() - ($2::int * INTERVAL '1 second'))
       AND NOT EXISTS (
         SELECT 1 FROM chitiettrangthai_hdkdl_theokdl s
         WHERE s.hd_kdl_ma = hd.hd_kdl_ma AND s.ttd_ma IN ('DA_THANH_TOAN', 'HOAN_THANH')
       )
     ORDER BY hd.hd_kdl_thoidiemlap DESC
     LIMIT 1
   ) h ON TRUE
   WHERE lt.kh_ma = $1 AND (lt.lt_dadat = FALSE OR h.hd_kdl_ma IS NOT NULL)
   ORDER BY COALESCE(lt.lt_thoidiemcapnhat, lt.lt_thoidiemtao) DESC`,
  [khMa, expireSeconds]
)).rows;

const lockCustomer = (khMa, client = db) => client.query(
  'SELECT kh_ma FROM khachhang WHERE kh_ma = $1 FOR UPDATE',
  [khMa]
);

const countOpen = async (khMa, client = db) => (await client.query(
  'SELECT COUNT(*)::int AS total FROM lichtrinh WHERE kh_ma = $1 AND lt_dadat = FALSE',
  [khMa]
)).rows[0]?.total || 0;

const findOwned = async (ltMa, khMa, client = db, forUpdate = false) => (await client.query(
  `SELECT * FROM lichtrinh WHERE lt_ma = $1 AND kh_ma = $2${forUpdate ? ' FOR UPDATE' : ''}`,
  [ltMa, khMa]
)).rows[0] || null;

const insert = async (data, client = db) => (await client.query(
  `INSERT INTO lichtrinh
     (lt_ma, lt_ten, lt_mota, lt_ngaybatdau, lt_ngayketthuc, lt_thoidiemtao, lt_thoidiemcapnhat, lt_dadat, kh_ma)
   VALUES ($1, $2, $3, NULL, NULL, NOW(), NOW(), FALSE, $4)
   RETURNING *`,
  [data.lt_ma, data.lt_ten, data.lt_mota, data.kh_ma]
)).rows[0];

const update = (ltMa, khMa, data, client = db) => client.query(
  `UPDATE lichtrinh
   SET lt_ten = $3, lt_mota = $4, lt_thoidiemcapnhat = NOW()
   WHERE lt_ma = $1 AND kh_ma = $2`,
  [ltMa, khMa, data.lt_ten, data.lt_mota]
);

const remove = (ltMa, khMa, client = db) => client.query(
  'DELETE FROM lichtrinh WHERE lt_ma = $1 AND kh_ma = $2',
  [ltMa, khMa]
);

const refreshDates = (ltMa, client = db) => client.query(
  `UPDATE lichtrinh
   SET lt_ngaybatdau = s.ngay_min,
       lt_ngayketthuc = s.ngay_max,
       lt_thoidiemcapnhat = NOW()
   FROM (
     SELECT MIN(ngay) AS ngay_min, MAX(ngay) AS ngay_max FROM (
       SELECT (ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS ngay
       FROM chitietlichtrinh_dvkdl WHERE lt_ma = $1
       UNION ALL
       SELECT (ctlt_dtq_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS ngay
       FROM chitietlichtrinh_dtq WHERE lt_ma = $1
     ) g
   ) s
   WHERE lichtrinh.lt_ma = $1`,
  [ltMa]
);

module.exports = { listOpen, lockCustomer, countOpen, findOwned, insert, update, remove, refreshDates };
