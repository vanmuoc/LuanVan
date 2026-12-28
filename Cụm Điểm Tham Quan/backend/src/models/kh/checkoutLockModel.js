const db = require('../../config/db');

const findItinerary = async (ltMa, khMa, client = db, forUpdate = false) => (await client.query(
  `SELECT * FROM lichtrinh WHERE lt_ma = $1 AND kh_ma = $2${forUpdate ? ' FOR UPDATE' : ''}`,
  [ltMa, khMa]
)).rows[0] || null;

// NC-04: đơn CHO_THANH_TOAN chỉ chặn trong thời gian giữ chỗ (hold + ân hạn);
// đơn đã thanh toán vẫn chặn như hành vi cũ. expireSeconds = null giữ nguyên luật cũ.
const hasPendingOrder = async (khMa, client = db, expireSeconds = null) => (await client.query(
  `SELECT 1 FROM hoadonkhudulich h
   JOIN LATERAL (
     SELECT c.ttd_ma FROM chitiettrangthai_hdkdl c
     WHERE c.hd_kdl_ma = h.hd_kdl_ma ORDER BY c.cttt_hdkdl_thoidiem DESC LIMIT 1
   ) t ON TRUE
   WHERE h.kh_ma = $1
     AND (
       t.ttd_ma = 'DA_THANH_TOAN'
       OR (
         t.ttd_ma = 'CHO_THANH_TOAN'
         AND ($2::int IS NULL OR h.hd_kdl_thoidiemlap >= NOW() - ($2::int * INTERVAL '1 second'))
       )
     )
   LIMIT 1`,
  [khMa, expireSeconds]
)).rows.length > 0;

const missingPayeeKdls = async (kdlMas, client = db) => (await client.query(
  `SELECT k.kdl_ma FROM unnest($1::text[]) AS k(kdl_ma)
   WHERE NOT EXISTS (
     SELECT 1 FROM thongtinnhantien_kdl t
     WHERE t.kdl_ma = k.kdl_ma AND t.ttnt_kdl_macdinh = TRUE AND t.ttnt_kdl_webhook_secret IS NOT NULL
   )`,
  [kdlMas]
)).rows.map((r) => r.kdl_ma);

const lockDtqStock = async (key, client = db) => (await client.query(
  `SELECT dtqton_soluongton FROM dtq_tonngay
   WHERE dtq_ma = $1 AND dtv_ma = $2 AND kgpvkdl_ma = $3 AND dtqton_ngay = $4::date FOR UPDATE`,
  [key.dtq_ma, key.dtv_ma, key.kgpvkdl_ma, key.ngay]
)).rows[0] || null;

const lockDvStock = async (key, client = db) => (await client.query(
  `SELECT dvkdlton_soluongton FROM dvkdl_tonngay
   WHERE dvkdl_ma = $1 AND dtv_ma = $2 AND kgpvkdl_ma = $3 AND dvkdlton_ngay = $4::date FOR UPDATE`,
  [key.dvkdl_ma, key.dtv_ma, key.kgpvkdl_ma, key.ngay]
)).rows[0] || null;

const updateDichVuSnapshot = (row, client = db) => client.query(
  `UPDATE chitietlichtrinh_dvkdl
   SET ctlt_dvkdl_dongia = $1, ctlt_dvkdl_thanhtien = $2, ctlt_dvkdl_tongtienchieckhau = $3
   WHERE dtv_ma = $4 AND dvkdl_ma = $5 AND lt_ma = $6 AND kgpvkdl_ma = $7
     AND ctlt_dvkdl_thoidiemdukien = $8::timestamptz`,
  [row.dongia, row.thanhtien, row.chieckhau, row.dtv_ma, row.ma, row.lt_ma, row.kgpvkdl_ma, row.thoidiem]
);

const updateDtqSnapshot = (row, client = db) => client.query(
  `UPDATE chitietlichtrinh_dtq
   SET ctlt_dtq_dongia = $1, ctlt_dtq_thanhtien = $2, ctlt_dtq_tongtienchieckhau = $3
   WHERE dtv_ma = $4 AND dtq_ma = $5 AND lt_ma = $6 AND kgpvkdl_ma = $7
     AND ctlt_dtq_thoidiemdukien = $8::timestamptz`,
  [row.dongia, row.thanhtien, row.chieckhau, row.dtv_ma, row.ma, row.lt_ma, row.kgpvkdl_ma, row.thoidiem]
);

const decrementDvStock = (key, qty, client = db) => client.query(
  `UPDATE dvkdl_tonngay SET dvkdlton_soluongton = dvkdlton_soluongton - $5
   WHERE dvkdl_ma = $1 AND dtv_ma = $2 AND kgpvkdl_ma = $3 AND dvkdlton_ngay = $4::date`,
  [key.dvkdl_ma, key.dtv_ma, key.kgpvkdl_ma, key.ngay, qty]
);

const decrementDtqStock = (key, qty, client = db) => client.query(
  `UPDATE dtq_tonngay SET dtqton_soluongton = dtqton_soluongton - $5
   WHERE dtq_ma = $1 AND dtv_ma = $2 AND kgpvkdl_ma = $3 AND dtqton_ngay = $4::date`,
  [key.dtq_ma, key.dtv_ma, key.kgpvkdl_ma, key.ngay, qty]
);

const incrementDvPurchase = (ma, qty, client = db) => client.query(
  'UPDATE dichvu_kdl SET dvkdl_luotmua = COALESCE(dvkdl_luotmua, 0) + $2 WHERE dvkdl_ma = $1',
  [ma, qty]
);

const incrementDtqPurchase = (ma, qty, client = db) => client.query(
  'UPDATE diem_tham_quan SET dtq_luotmua = COALESCE(dtq_luotmua, 0) + $2 WHERE dtq_ma = $1',
  [ma, qty]
);

const markItineraryOrdered = (ltMa, client = db) => client.query(
  'UPDATE lichtrinh SET lt_dadat = TRUE, lt_thoidiemcapnhat = NOW() WHERE lt_ma = $1',
  [ltMa]
);

module.exports = {
  findItinerary,
  hasPendingOrder,
  missingPayeeKdls,
  lockDtqStock,
  lockDvStock,
  updateDichVuSnapshot,
  updateDtqSnapshot,
  decrementDvStock,
  decrementDtqStock,
  incrementDvPurchase,
  incrementDtqPurchase,
  markItineraryOrdered,
};
