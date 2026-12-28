const db = require('../../config/db');

// Tra đúng một tài khoản nhận tiền theo token webhook (KDL trước, Sàn sau).
const findPayeeByToken = async (token) => (await db.query(
  `SELECT 'kdl' AS loai, kdl_ma AS owner_ma, ttnt_kdl_sotaikhoan AS sotaikhoan,
          ttnt_kdl_webhook_secret AS secret, nhg_ma
   FROM thongtinnhantien_kdl WHERE ttnt_kdl_webhook_token = $1
   UNION ALL
   SELECT 'san', stmdtdl_ma, ttnt_stmdtdl_sotaikhoan, ttnt_stmdtdl_webhook_secret, nhg_ma
   FROM thongtinnhantien_stmdtdl WHERE ttnt_stmdtdl_webhook_token = $1
   LIMIT 1`,
  [token]
)).rows[0] || null;

// Token webhook phải là duy nhất trên phạm vi cả KDL lẫn Sàn (tra cứu union khi nhận webhook).
const isWebhookTokenTaken = async (token, client = db) => (await client.query(
  `SELECT 1 FROM thongtinnhantien_kdl WHERE ttnt_kdl_webhook_token = $1
   UNION ALL
   SELECT 1 FROM thongtinnhantien_stmdtdl WHERE ttnt_stmdtdl_webhook_token = $1
   LIMIT 1`,
  [token]
)).rows.length > 0;

// Tài khoản mặc định của KDL (dùng cho endpoint giả lập SePay ở môi trường dev).
const findDefaultPayeeByKdl = async (kdlMa) => (await db.query(
  `SELECT 'kdl' AS loai, kdl_ma AS owner_ma, ttnt_kdl_sotaikhoan AS sotaikhoan,
          ttnt_kdl_webhook_secret AS secret, nhg_ma
   FROM thongtinnhantien_kdl
   WHERE kdl_ma = $1 AND ttnt_kdl_macdinh = TRUE
   ORDER BY ttnt_kdl_sotaikhoan LIMIT 1`,
  [kdlMa]
)).rows[0] || null;

// ON CONFLICT chống xử lý trùng tuyệt đối theo gdsp_sepay_id (SePay retry).
const insertTransaction = async (data, client = db) => (await client.query(
  `INSERT INTO giaodich_sepay
     (gdsp_ma, gdsp_sepay_id, gdsp_nganhang, gdsp_sotaikhoan, gdsp_loaigiaodich, gdsp_sotien,
      gdsp_noidung, gdsp_madoisoat, gdsp_mathamchieu, gdsp_thoidiemgiaodich, gdsp_dakhop, gdsp_ketqua)
   VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, FALSE, NULL)
   ON CONFLICT (gdsp_sepay_id) DO NOTHING
   RETURNING gdsp_ma`,
  [data.gdsp_ma, data.gdsp_sepay_id, data.gdsp_nganhang, data.gdsp_sotaikhoan,
    data.gdsp_loaigiaodich, data.gdsp_sotien, data.gdsp_noidung, data.gdsp_madoisoat,
    data.gdsp_mathamchieu, data.gdsp_thoidiemgiaodich]
)).rows[0] || null;

const updateResult = (gdspMa, madoisoat, dakhop, ketqua, client = db) => client.query(
  `UPDATE giaodich_sepay SET gdsp_madoisoat = $2, gdsp_dakhop = $3, gdsp_ketqua = $4
   WHERE gdsp_ma = $1`,
  [gdspMa, madoisoat, dakhop, ketqua]
);

// NC-04: khóa đơn cha TRƯỚC rồi mới khóa dòng phần đơn — cùng thứ tự với luồng hủy giữ chỗ
// nên webhook và job hết hạn không thể deadlock, cũng không thể vừa hủy vừa phát hành vé.
const findInvoiceByMadoisoat = async (madoisoat, kdlMa, client = db) => {
  const found = (await client.query(
    `SELECT hd_kdl_ma, kdl_ma FROM hoadonkdltheokdl
     WHERE hdtkdl_madoisoat = $1 AND kdl_ma = $2`,
    [madoisoat, kdlMa]
  )).rows[0];
  if (!found) return null;
  await client.query(
    'SELECT hd_kdl_ma FROM hoadonkhudulich WHERE hd_kdl_ma = $1 FOR UPDATE',
    [found.hd_kdl_ma]
  );
  const sub = (await client.query(
    `SELECT hd_kdl_ma, kdl_ma, hdtkdl_tongtienthanhtoan
     FROM hoadonkdltheokdl
     WHERE hdtkdl_madoisoat = $1 AND kdl_ma = $2
     FOR UPDATE`,
    [madoisoat, kdlMa]
  )).rows[0];
  if (!sub) return null;
  const info = (await client.query(
    `SELECT h.kh_ma, k.kdl_ten, lt.lt_ten
     FROM hoadonkhudulich h
     JOIN lichtrinh lt ON lt.lt_ma = h.lt_ma
     JOIN khudulich k ON k.kdl_ma = $2
     WHERE h.hd_kdl_ma = $1`,
    [sub.hd_kdl_ma, sub.kdl_ma]
  )).rows[0] || {};
  return { ...sub, ...info };
};

const findOwnedSubOrder = async (hdMa, khMa, kdlMa, client = db) => (await client.query(
  `SELECT s.hd_kdl_ma, s.kdl_ma, s.hdtkdl_madoisoat, s.hdtkdl_tongtienthanhtoan
   FROM hoadonkdltheokdl s JOIN hoadonkhudulich h ON h.hd_kdl_ma = s.hd_kdl_ma
   WHERE s.hd_kdl_ma = $1 AND h.kh_ma = $2 AND s.kdl_ma = $3`,
  [hdMa, khMa, kdlMa]
)).rows[0] || null;

const findLatestSubStatus = async (hdMa, kdlMa, client = db) => (await client.query(
  `SELECT ttd_ma FROM chitiettrangthai_hdkdl_theokdl
   WHERE hd_kdl_ma = $1 AND kdl_ma = $2
   ORDER BY cttt_hdkdl_kdl_thoidiem DESC LIMIT 1`,
  [hdMa, kdlMa]
)).rows[0] || null;

const listLatestSubStatuses = async (hdMa, client = db) => (await client.query(
  `SELECT DISTINCT ON (kdl_ma) kdl_ma, ttd_ma FROM chitiettrangthai_hdkdl_theokdl
   WHERE hd_kdl_ma = $1 ORDER BY kdl_ma, cttt_hdkdl_kdl_thoidiem DESC`,
  [hdMa]
)).rows;

const findLatestParentStatus = async (hdMa, client = db) => (await client.query(
  `SELECT ttd_ma FROM chitiettrangthai_hdkdl
   WHERE hd_kdl_ma = $1 ORDER BY cttt_hdkdl_thoidiem DESC LIMIT 1`,
  [hdMa]
)).rows[0] || null;

const insertSubStatus = (hdMa, kdlMa, ttdMa, thoidiem, ghichu, client = db) => client.query(
  `INSERT INTO chitiettrangthai_hdkdl_theokdl
     (cttt_hdkdl_kdl_thoidiem, cttt_hdkdl_kdl_ghichu, hd_kdl_ma, kdl_ma, ttd_ma)
   VALUES ($1, $2, $3, $4, $5)`,
  [thoidiem, ghichu, hdMa, kdlMa, ttdMa]
);

const insertParentStatus = (hdMa, ttdMa, thoidiem, ghichu, client = db) => client.query(
  `INSERT INTO chitiettrangthai_hdkdl (cttt_hdkdl_thoidiem, cttt_hdkdl_ghichu, hd_kdl_ma, ttd_ma)
   VALUES ($1, $2, $3, $4)`,
  [thoidiem, ghichu, hdMa, ttdMa]
);

module.exports = {
  findPayeeByToken,
  isWebhookTokenTaken,
  findDefaultPayeeByKdl,
  insertTransaction,
  updateResult,
  findInvoiceByMadoisoat,
  findOwnedSubOrder,
  findLatestSubStatus,
  listLatestSubStatuses,
  findLatestParentStatus,
  insertSubStatus,
  insertParentStatus,
};
