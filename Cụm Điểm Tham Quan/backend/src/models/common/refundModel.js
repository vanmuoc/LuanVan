const db = require('../../config/db');
const q = (sql, params, client = db) => client.query(sql, params);
const rowsOf = async (sql, params, client) => (await q(sql, params, client)).rows;

const SELECT = `SELECT ht.*, nh.nhg_ten, nh.nhg_logo, nh.nhg_bin, k.kdl_ten, kh.kh_ten, kh.kh_sdt,
    tk.ttnt_kh_tenchutaikhoan
  FROM hoantien_kdl ht
  JOIN nganhang nh ON nh.nhg_ma = ht.nhg_ma
  JOIN khudulich k ON k.kdl_ma = ht.kdl_ma
  JOIN khachhang kh ON kh.kh_ma = ht.kh_ma
  JOIN thongtinnhantien_kh tk ON tk.kh_ma = ht.kh_ma AND tk.nhg_ma = ht.nhg_ma
    AND tk.ttnt_kh_sotaikhoan = ht.ttnt_kh_sotaikhoan`;

const SAN_WHERE = `($1::text IS NULL OR ht.ht_kdl_trangthai = $1)
  AND ($2::text IS NULL OR ht.ht_kdl_ten ILIKE '%' || $2 || '%' OR k.kdl_ten ILIKE '%' || $2 || '%'
    OR kh.kh_ten ILIKE '%' || $2 || '%' OR kh.kh_sdt ILIKE '%' || $2 || '%')`;

// Khóa đúng dòng phiếu hoàn / phần đơn KDL để tránh khóa lan hoặc vượt hạn mức khi duyệt song song.
const lock = (ma, client = db) => q('SELECT ht_kdl_ma FROM hoantien_kdl WHERE ht_kdl_ma = $1 FOR UPDATE', [ma], client);
const lockSub = (hdMa, kdlMa, client = db) => q(
  'SELECT hd_kdl_ma FROM hoadonkdltheokdl WHERE hd_kdl_ma = $1 AND kdl_ma = $2 FOR UPDATE', [hdMa, kdlMa], client
);

const find = async (ma, client = db) => (await rowsOf(`${SELECT} WHERE ht.ht_kdl_ma = $1`, [ma], client))[0] || null;
const listForOrder = (hdMa, client = db) => rowsOf(`${SELECT} WHERE ht.hd_kdl_ma = $1 ORDER BY ht.ht_kdl_thoidiemlap DESC`, [hdMa], client);
const listForSub = (hdMa, kdlMa, client = db) => rowsOf(
  `${SELECT} WHERE ht.hd_kdl_ma = $1 AND ht.kdl_ma = $2 ORDER BY ht.ht_kdl_thoidiemlap DESC`, [hdMa, kdlMa], client
);

const listForKdl = (kdlMa, p, limit, offset, client = db) => rowsOf(
  `${SELECT} WHERE ht.kdl_ma = $2 AND ($1::text IS NULL OR ht.ht_kdl_trangthai = $1)
   ORDER BY ht.ht_kdl_thoidiemlap DESC LIMIT $3 OFFSET $4`, [p.trangthai, kdlMa, limit, offset], client
);
const countForKdl = async (kdlMa, p, client = db) => (await rowsOf(
  `SELECT COUNT(*)::int AS total FROM hoantien_kdl ht
   WHERE ht.kdl_ma = $2 AND ($1::text IS NULL OR ht.ht_kdl_trangthai = $1)`, [p.trangthai, kdlMa], client
))[0]?.total || 0;

const listForSan = (p, limit, offset, client = db) => rowsOf(
  `${SELECT} WHERE ${SAN_WHERE} ORDER BY ht.ht_kdl_thoidiemlap DESC LIMIT $3 OFFSET $4`, [p.trangthai, p.q, limit, offset], client
);
const countForSan = async (p, client = db) => (await rowsOf(
  `SELECT COUNT(*)::int AS total FROM hoantien_kdl ht
   JOIN khudulich k ON k.kdl_ma = ht.kdl_ma JOIN khachhang kh ON kh.kh_ma = ht.kh_ma WHERE ${SAN_WHERE}`,
  [p.trangthai, p.q], client
))[0]?.total || 0;

const sumBySub = async (hdMa, kdlMa, client = db) => (await rowsOf(
  'SELECT COALESCE(SUM(ht_kdl_sotienhoan), 0) AS total FROM hoantien_kdl WHERE hd_kdl_ma = $1 AND kdl_ma = $2',
  [hdMa, kdlMa], client
))[0]?.total || '0';

const insert = (d, client = db) => q(
  `INSERT INTO hoantien_kdl (ht_kdl_ma, ht_kdl_ten, ht_kdl_mota, ht_kdl_sotienhoan, ht_kdl_nguoichuyen,
     ht_kdl_thoidiemlap, ht_kdl_trangthai, ht_kdl_trangthaihoantien, hd_kdl_ma, kdl_ma, kh_ma, nhg_ma,
     ttnt_kh_sotaikhoan, ycxlsc_kdl_ma)
   VALUES ($1, $2, $3, $4, 'KDL', NOW(), 'CHO_CHUYEN_TIEN', FALSE, $5, $6, $7, $8, $9, $10)`,
  [d.ma, d.ten, d.mota, d.sotien, d.hd_kdl_ma, d.kdl_ma, d.kh_ma, d.nhg_ma, d.ttnt_kh_sotaikhoan, d.ycxlsc_kdl_ma], client
);

const setProof = (ma, d, client = db) => q(
  `UPDATE hoantien_kdl SET ht_kdl_nguoichuyen = $2, ht_kdl_hinhanh = $3, ht_kdl_ghichuchuyen = $4,
     ht_kdl_thoidiemchuyen = NOW(), ht_kdl_trangthai = 'CHO_KHACH_XAC_NHAN', ht_kdl_trangthaihoantien = FALSE
   WHERE ht_kdl_ma = $1`, [ma, d.nguoi_chuyen, d.hinh_anh, d.ghichu], client
);

const confirm = (ma, client = db) => q(
  `UPDATE hoantien_kdl SET ht_kdl_trangthai = 'DA_HOAN_TIEN', ht_kdl_trangthaihoantien = TRUE,
     ht_kdl_thoidiemhoantien = NOW() WHERE ht_kdl_ma = $1`, [ma], client
);

const dispute = (ma, lyDo, client = db) => q(
  `UPDATE hoantien_kdl SET ht_kdl_trangthai = 'KHIEU_NAI_CHUA_NHAN', ht_kdl_trangthaihoantien = FALSE,
     ht_kdl_lydokhieunai = $2 WHERE ht_kdl_ma = $1`, [ma, lyDo], client
);

const appendNote = `COALESCE(ht_kdl_lydokhieunai, '') || CASE WHEN $2::text IS NULL THEN '' ELSE E'\\n[Phân xử Sàn] ' || $2 END`;

const resolveAccept = (ma, ghiChu, client = db) => q(
  `UPDATE hoantien_kdl SET ht_kdl_trangthai = 'DA_HOAN_TIEN', ht_kdl_trangthaihoantien = TRUE,
     ht_kdl_thoidiemhoantien = NOW(), ht_kdl_lydokhieunai = ${appendNote} WHERE ht_kdl_ma = $1`, [ma, ghiChu], client
);

const requestNewProof = (ma, ghiChu, client = db) => q(
  `UPDATE hoantien_kdl SET ht_kdl_trangthai = 'CHO_CHUYEN_TIEN', ht_kdl_trangthaihoantien = FALSE,
     ht_kdl_hinhanh = NULL, ht_kdl_ghichuchuyen = NULL, ht_kdl_thoidiemchuyen = NULL,
     ht_kdl_lydokhieunai = ${appendNote} WHERE ht_kdl_ma = $1`, [ma, ghiChu], client
);

const listExpiredForAuto = (client = db) => rowsOf(
  `SELECT ht_kdl_ma FROM hoantien_kdl WHERE ht_kdl_trangthai = 'CHO_KHACH_XAC_NHAN'
     AND ht_kdl_thoidiemchuyen IS NOT NULL AND ht_kdl_thoidiemchuyen <= NOW() - INTERVAL '72 hours'
   ORDER BY ht_kdl_thoidiemchuyen LIMIT 200`, [], client
);

module.exports = {
  find, lock, lockSub, listForOrder, listForSub, listForKdl, countForKdl, listForSan, countForSan, sumBySub,
  insert, setProof, confirm, dispute, resolveAccept, requestNewProof, listExpiredForAuto,
};
