const db = require('../../config/db');

const rows = async (sql, params, client = db) => (await client.query(sql, params)).rows;
const one = async (sql, params, client = db) => (await rows(sql, params, client))[0] || null;

// [KH-16] Chỉ hóa đơn thuộc đúng khách hàng mới được đọc điều kiện đánh giá
const findOwnedOrder = (hdMa, khMa, client = db) => one(
  `SELECT hd_kdl_ma, lt_ma FROM hoadonkhudulich WHERE hd_kdl_ma = $1 AND kh_ma = $2 LIMIT 1`,
  [hdMa, khMa], client
);

const findSubStatus = (hdMa, kdlMa, client = db) => one(
  `SELECT ttd_ma FROM chitiettrangthai_hdkdl_theokdl
   WHERE hd_kdl_ma = $1 AND kdl_ma = $2 ORDER BY cttt_hdkdl_kdl_thoidiem DESC LIMIT 1`,
  [hdMa, kdlMa], client
);

const findKdlBrief = (kdlMa, client = db) => one(
  `SELECT kdl_ma, kdl_ten FROM khudulich WHERE kdl_ma = $1 LIMIT 1`, [kdlMa], client
);

// Mục DV/DTQ thuộc đúng phần đơn KDL (qua lt_ma) và có ít nhất 1 vé đã check-in
const ELIGIBLE_DV = `SELECT DISTINCT dv.dvkdl_ma, dv.dvkdl_ten FROM chitietlichtrinh_dvkdl ct
  JOIN dichvu_kdl dv ON dv.dvkdl_ma = ct.dvkdl_ma
  JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
  WHERE ct.lt_ma = $1 AND dm.kdl_ma = $2
    AND EXISTS (SELECT 1 FROM ve_dv_kdl v
      WHERE v.lt_ma = ct.lt_ma AND v.dvkdl_ma = ct.dvkdl_ma AND v.ve_dv_kdl_thoidiemcheckin IS NOT NULL)`;

const ELIGIBLE_DTQ = `SELECT DISTINCT dtq.dtq_ma, dtq.dtq_ten FROM chitietlichtrinh_dtq ct
  JOIN diem_tham_quan dtq ON dtq.dtq_ma = ct.dtq_ma
  JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
  WHERE ct.lt_ma = $1 AND dm.kdl_ma = $2
    AND EXISTS (SELECT 1 FROM ve_dtq_kdl v
      WHERE v.lt_ma = ct.lt_ma AND v.dtq_ma = ct.dtq_ma AND v.ve_dtq_kdl_thoidiemcheckin IS NOT NULL)`;

const listEligibleDv = (ltMa, kdlMa, client = db) => rows(ELIGIBLE_DV, [ltMa, kdlMa], client);
const listEligibleDtq = (ltMa, kdlMa, client = db) => rows(ELIGIBLE_DTQ, [ltMa, kdlMa], client);

const reviewedDv = async (hdMa, client = db) =>
  (await rows(`SELECT dvkdl_ma FROM danhgiakdl WHERE hd_kdl_ma = $1`, [hdMa], client)).map((r) => r.dvkdl_ma);
const reviewedDtq = async (hdMa, client = db) =>
  (await rows(`SELECT dtq_ma FROM danhgiadiemthamquan WHERE hd_kdl_ma = $1`, [hdMa], client)).map((r) => r.dtq_ma);
const hasServiceReview = async (hdMa, kdlMa, client = db) => Boolean(await one(
  `SELECT 1 AS ok FROM danhgiaphucvukdl WHERE hd_kdl_ma = $1 AND kdl_ma = $2`, [hdMa, kdlMa], client
));

const insertDvReview = (d, client) => client.query(
  `INSERT INTO danhgiakdl (dgdvkdl_thoidiem, dgdvkdl_sao, dgdvkdl_noidung, dgdvkdl_hinhanh, dgdvkdl_video, dvkdl_ma, hd_kdl_ma)
   VALUES (NOW(), $1, $2, $3, $4, $5, $6)`,
  [d.sao, d.noidung, d.hinhanh, d.video, d.dvkdl_ma, d.hd_kdl_ma]
);

const insertDtqReview = (d, client) => client.query(
  `INSERT INTO danhgiadiemthamquan (dgdtq_thoidiem, dgdtq_sao, dgdtq_noidung, dgdtq_hinhanh, dgdtq_video, dtq_ma, hd_kdl_ma)
   VALUES (NOW(), $1, $2, $3, $4, $5, $6)`,
  [d.sao, d.noidung, d.hinhanh, d.video, d.dtq_ma, d.hd_kdl_ma]
);

const insertServiceReview = (d, client) => client.query(
  `INSERT INTO danhgiaphucvukdl (dgpgkdl_thoidiem, dgpgkdl_sao, dgpgkdl_noidung, dgpgkdl_hinhanh, dgpgkdl_video, hd_kdl_ma, kdl_ma)
   VALUES (NOW(), $1, $2, $3, $4, $5, $6)`,
  [d.sao, d.noidung, d.hinhanh, d.video, d.hd_kdl_ma, d.kdl_ma]
);

// [KDL-15] Chỉ phản hồi đánh giá thuộc đúng DV/DTQ/KDL của KDL đang đăng nhập
const findDvReview = (hdMa, dvMa, kdlMa, client = db) => one(
  `SELECT dg.dvkdl_ma FROM danhgiakdl dg
   JOIN dichvu_kdl dv ON dv.dvkdl_ma = dg.dvkdl_ma
   JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
   WHERE dg.hd_kdl_ma = $1 AND dg.dvkdl_ma = $2 AND dm.kdl_ma = $3 LIMIT 1`,
  [hdMa, dvMa, kdlMa], client
);

const findDtqReview = (hdMa, dtqMa, kdlMa, client = db) => one(
  `SELECT dg.dtq_ma FROM danhgiadiemthamquan dg
   JOIN diem_tham_quan dtq ON dtq.dtq_ma = dg.dtq_ma
   JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
   WHERE dg.hd_kdl_ma = $1 AND dg.dtq_ma = $2 AND dm.kdl_ma = $3 LIMIT 1`,
  [hdMa, dtqMa, kdlMa], client
);

const replyDvReview = (hdMa, dvMa, noidung, client = db) => client.query(
  `UPDATE danhgiakdl SET dgdvkdl_noidungphanhoi = $1, dgdvkdl_thoidiemphanhoi = NOW()
   WHERE hd_kdl_ma = $2 AND dvkdl_ma = $3`, [noidung, hdMa, dvMa]
);

const replyDtqReview = (hdMa, dtqMa, noidung, client = db) => client.query(
  `UPDATE danhgiadiemthamquan SET dgdtq_noidungphanhoi = $1, dgdtq_thoidiemphanhoi = NOW()
   WHERE hd_kdl_ma = $2 AND dtq_ma = $3`, [noidung, hdMa, dtqMa]
);

const replyServiceReview = (hdMa, kdlMa, noidung, client = db) => client.query(
  `UPDATE danhgiaphucvukdl SET dgpgkdl_noidungphanhoi = $1, dgpgkdl_thoidiemphanhoi = NOW()
   WHERE hd_kdl_ma = $2 AND kdl_ma = $3`, [noidung, hdMa, kdlMa]
);

module.exports = {
  findOwnedOrder, findSubStatus, findKdlBrief,
  listEligibleDv, listEligibleDtq, reviewedDv, reviewedDtq, hasServiceReview,
  insertDvReview, insertDtqReview, insertServiceReview,
  findDvReview, findDtqReview, replyDvReview, replyDtqReview, replyServiceReview,
};
