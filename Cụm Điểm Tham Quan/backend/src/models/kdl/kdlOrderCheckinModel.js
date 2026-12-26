const db = require('../../config/db');

const updateCheckin = (loai, maList, thoidiem, ghichu, client = db) => client.query(
  loai === 'dich-vu'
    ? `UPDATE ve_dv_kdl SET ve_dv_kdl_thoidiemcheckin = $2, ve_dv_kdl_ghichucheckin = $3
       WHERE ve_dv_kdl_ma = ANY($1::text[])`
    : `UPDATE ve_dtq_kdl SET ve_dtq_kdl_thoidiemcheckin = $2, ve_dtq_kdl_ghichucheckin = $3
       WHERE ve_dtq_kdl_ma = ANY($1::text[])`,
  [maList, thoidiem, ghichu]
);

const countUnchecked = async (hdMa, kdlMa, client = db) => (await client.query(
  `SELECT COUNT(*)::int AS con_lai FROM (
     SELECT v.ve_dv_kdl_ma FROM ve_dv_kdl v
     JOIN hoadonkhudulich h ON h.lt_ma = v.lt_ma
     JOIN dichvu_kdl dv ON dv.dvkdl_ma = v.dvkdl_ma
     JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
     WHERE h.hd_kdl_ma = $1 AND dm.kdl_ma = $2 AND v.ve_dv_kdl_thoidiemcheckin IS NULL
     UNION ALL
     SELECT v.ve_dtq_kdl_ma FROM ve_dtq_kdl v
     JOIN hoadonkhudulich h ON h.lt_ma = v.lt_ma
     JOIN diem_tham_quan dtq ON dtq.dtq_ma = v.dtq_ma
     JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
     WHERE h.hd_kdl_ma = $1 AND dm.kdl_ma = $2 AND v.ve_dtq_kdl_thoidiemcheckin IS NULL
   ) q`,
  [hdMa, kdlMa]
)).rows[0].con_lai;

const listSubStatuses = async (hdMa, kdlMa, client = db) => (await client.query(
  `SELECT ttd_ma AS trang_thai, cttt_hdkdl_kdl_thoidiem AS thoidiem, cttt_hdkdl_kdl_ghichu AS ghichu
   FROM chitiettrangthai_hdkdl_theokdl
   WHERE hd_kdl_ma = $1 AND kdl_ma = $2 ORDER BY cttt_hdkdl_kdl_thoidiem`,
  [hdMa, kdlMa]
)).rows;

const findLatestSubStatus = async (hdMa, kdlMa, client = db) => (await client.query(
  `SELECT ttd_ma AS trang_thai FROM chitiettrangthai_hdkdl_theokdl
   WHERE hd_kdl_ma = $1 AND kdl_ma = $2 ORDER BY cttt_hdkdl_kdl_thoidiem DESC LIMIT 1`,
  [hdMa, kdlMa]
)).rows[0] || null;

const listLatestSubStatuses = async (hdMa, client = db) => (await client.query(
  `SELECT DISTINCT ON (kdl_ma) kdl_ma, ttd_ma AS trang_thai
   FROM chitiettrangthai_hdkdl_theokdl WHERE hd_kdl_ma = $1
   ORDER BY kdl_ma, cttt_hdkdl_kdl_thoidiem DESC`,
  [hdMa]
)).rows;

const findLatestParentStatus = async (hdMa, client = db) => (await client.query(
  `SELECT ttd_ma AS trang_thai FROM chitiettrangthai_hdkdl
   WHERE hd_kdl_ma = $1 ORDER BY cttt_hdkdl_thoidiem DESC LIMIT 1`,
  [hdMa]
)).rows[0] || null;

// Khóa đơn cha trước khi đọc trạng thái các KDL con: 2 KDL check-in đồng thời vẫn đồng bộ được.
const lockParentOrder = async (hdMa, client = db) => (await client.query(
  `SELECT hd_kdl_ma FROM hoadonkhudulich WHERE hd_kdl_ma = $1 FOR UPDATE`,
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

const findNotifyInfo = async (hdMa, kdlMa, client = db) => (await client.query(
  `SELECT h.kh_ma, ht.lt_ten, k.kdl_ten
   FROM hoadonkdltheokdl s
   JOIN hoadonkhudulich h ON h.hd_kdl_ma = s.hd_kdl_ma
   JOIN lichtrinh ht ON ht.lt_ma = h.lt_ma
   JOIN khudulich k ON k.kdl_ma = s.kdl_ma
   WHERE s.hd_kdl_ma = $1 AND s.kdl_ma = $2`,
  [hdMa, kdlMa]
)).rows[0] || null;

module.exports = {
  updateCheckin,
  countUnchecked,
  listSubStatuses,
  findLatestSubStatus,
  listLatestSubStatuses,
  findLatestParentStatus,
  lockParentOrder,
  insertSubStatus,
  insertParentStatus,
  findNotifyInfo,
};
