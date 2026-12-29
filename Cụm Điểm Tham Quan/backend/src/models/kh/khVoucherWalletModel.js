const db = require('../../config/db');

const SAN_COLS = `v.mgg_san_ma AS ma, v.mgg_san_ten AS ten, v.mgg_san_mota AS mota,
  v.mgg_san_hinhanh AS hinhanh, v.mgg_san_video AS video, v.mgg_san_phantramgiam AS phantram,
  v.mgg_san_giatridontoithieu AS giatri_don_toi_thieu, v.mgg_san_soluongconlai AS soluongconlai,
  v.mgg_san_thoidiembatdau AS batdau, v.mgg_san_thoidiemketthuc AS ketthuc`;

const KDL_COLS = `v.mgg_kdl_ma AS ma, v.mgg_kdl_ten AS ten, v.mgg_kdl_mota AS mota,
  v.mgg_kdl_hinhanh AS hinhanh, v.mgg_kdl_phantram AS phantram,
  v.mgg_kdl_sotiengiamtoidamoilan AS so_tien_giam_toi_da, v.mgg_kdl_soluongconlai AS soluongconlai,
  v.mgg_kdl_thoigianbatdau AS batdau, v.mgg_kdl_thoigianketthuc AS ketthuc,
  k.kdl_ma, k.kdl_ten`;

const SAN_OK = `v.mgg_san_trangthai = TRUE AND NOW() BETWEEN v.mgg_san_thoidiembatdau AND v.mgg_san_thoidiemketthuc
  AND v.mgg_san_soluongconlai > 0`;
const KDL_OK = `v.mgg_kdl_trangthai = TRUE AND NOW() BETWEEN v.mgg_kdl_thoigianbatdau AND v.mgg_kdl_thoigianketthuc
  AND v.mgg_kdl_soluongconlai > 0`;

const listActiveSan = async (limit = null, offset = 0) => (await db.query(
  `SELECT ${SAN_COLS} FROM magiamgiasan v WHERE ${SAN_OK}
   ORDER BY v.mgg_san_thoidiembatdau DESC${limit ? ' LIMIT $1 OFFSET $2' : ''}`,
  limit ? [limit, offset] : []
)).rows;

const countActiveSan = async () => Number((await db.query(
  `SELECT COUNT(*)::int AS total FROM magiamgiasan v WHERE ${SAN_OK}`
)).rows[0]?.total || 0);

const listActiveKdl = async (kdlMa = null, limit = null, offset = 0) => (await db.query(
  `SELECT ${KDL_COLS} FROM magiamgiakhudulich v JOIN khudulich k ON k.kdl_ma = v.kdl_ma
   WHERE ${KDL_OK} AND ($1::text IS NULL OR v.kdl_ma = $1)
   ORDER BY v.mgg_kdl_thoigianbatdau DESC${limit ? ' LIMIT $2 OFFSET $3' : ''}`,
  limit ? [kdlMa, limit, offset] : [kdlMa]
)).rows;

const countActiveKdl = async (kdlMa = null) => Number((await db.query(
  `SELECT COUNT(*)::int AS total FROM magiamgiakhudulich v JOIN khudulich k ON k.kdl_ma = v.kdl_ma
   WHERE ${KDL_OK} AND ($1::text IS NULL OR v.kdl_ma = $1)`,
  [kdlMa]
)).rows[0]?.total || 0);

const findActiveSan = async (ma) => (await db.query(
  `SELECT ${SAN_COLS} FROM magiamgiasan v WHERE v.mgg_san_ma = $1 AND ${SAN_OK} LIMIT 1`, [ma]
)).rows[0] || null;

const findActiveKdl = async (ma) => (await db.query(
  `SELECT ${KDL_COLS} FROM magiamgiakhudulich v JOIN khudulich k ON k.kdl_ma = v.kdl_ma
   WHERE v.mgg_kdl_ma = $1 AND ${KDL_OK} LIMIT 1`, [ma]
)).rows[0] || null;

const savedSanIds = async (khMa) => (await db.query(
  `SELECT mgg_san_ma FROM kho_mggs_kh WHERE kh_ma = $1`, [khMa]
)).rows.map((r) => r.mgg_san_ma);

const savedKdlIds = async (khMa) => (await db.query(
  `SELECT mgg_kdl_ma FROM kho_mggkdl_kh WHERE kh_ma = $1`, [khMa]
)).rows.map((r) => r.mgg_kdl_ma);

const listSavedSan = async (khMa, limit = null, offset = 0) => (await db.query(
  `SELECT ${SAN_COLS}, w.kmggkh_thoidiem AS luu_luc
   FROM kho_mggs_kh w JOIN magiamgiasan v ON v.mgg_san_ma = w.mgg_san_ma
   WHERE w.kh_ma = $1 ORDER BY w.kmggkh_thoidiem DESC${limit ? ' LIMIT $2 OFFSET $3' : ''}`,
  limit ? [khMa, limit, offset] : [khMa]
)).rows;

const listSavedKdl = async (khMa, limit = null, offset = 0) => (await db.query(
  `SELECT ${KDL_COLS}, w.kmggkdl_thoidiem AS luu_luc
   FROM kho_mggkdl_kh w JOIN magiamgiakhudulich v ON v.mgg_kdl_ma = w.mgg_kdl_ma
   JOIN khudulich k ON k.kdl_ma = v.kdl_ma
   WHERE w.kh_ma = $1 ORDER BY w.kmggkdl_thoidiem DESC${limit ? ' LIMIT $2 OFFSET $3' : ''}`,
  limit ? [khMa, limit, offset] : [khMa]
)).rows;

const countSavedSan = async (khMa) => Number((await db.query(
  `SELECT COUNT(*)::int AS total FROM kho_mggs_kh w
   JOIN magiamgiasan v ON v.mgg_san_ma = w.mgg_san_ma WHERE w.kh_ma = $1`, [khMa]
)).rows[0]?.total || 0);

const countSavedKdl = async (khMa) => Number((await db.query(
  `SELECT COUNT(*)::int AS total FROM kho_mggkdl_kh w
   JOIN magiamgiakhudulich v ON v.mgg_kdl_ma = w.mgg_kdl_ma WHERE w.kh_ma = $1`, [khMa]
)).rows[0]?.total || 0);

const saveSan = (ma, khMa, client = db) => client.query(
  `INSERT INTO kho_mggs_kh (kh_ma, mgg_san_ma) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [khMa, ma]
);

const saveKdl = (ma, khMa, client = db) => client.query(
  `INSERT INTO kho_mggkdl_kh (kh_ma, mgg_kdl_ma) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [khMa, ma]
);

const unsaveSan = (ma, khMa) => db.query(`DELETE FROM kho_mggs_kh WHERE kh_ma = $1 AND mgg_san_ma = $2`, [khMa, ma]);
const unsaveKdl = (ma, khMa) => db.query(`DELETE FROM kho_mggkdl_kh WHERE kh_ma = $1 AND mgg_kdl_ma = $2`, [khMa, ma]);

const INVALID_SAN = `NOT (${SAN_OK}) OR v.mgg_san_ma IS NULL`;
const INVALID_KDL = `NOT (${KDL_OK}) OR v.mgg_kdl_ma IS NULL`;

const listInvalidSan = async (khMa) => (await db.query(
  `SELECT v.mgg_san_ma, v.mgg_san_ten FROM kho_mggs_kh w
   LEFT JOIN magiamgiasan v ON v.mgg_san_ma = w.mgg_san_ma WHERE w.kh_ma = $1 AND (${INVALID_SAN})`, [khMa]
)).rows;

const listInvalidKdl = async (khMa) => (await db.query(
  `SELECT v.mgg_kdl_ma, v.mgg_kdl_ten FROM kho_mggkdl_kh w
   LEFT JOIN magiamgiakhudulich v ON v.mgg_kdl_ma = w.mgg_kdl_ma WHERE w.kh_ma = $1 AND (${INVALID_KDL})`, [khMa]
)).rows;

const deleteInvalidSan = (khMa, client = db) => client.query(
  `DELETE FROM kho_mggs_kh w USING magiamgiasan v
   WHERE w.mgg_san_ma = v.mgg_san_ma AND w.kh_ma = $1 AND (${INVALID_SAN})`, [khMa]
);

const deleteInvalidKdl = (khMa, client = db) => client.query(
  `DELETE FROM kho_mggkdl_kh w USING magiamgiakhudulich v
   WHERE w.mgg_kdl_ma = v.mgg_kdl_ma AND w.kh_ma = $1 AND (${INVALID_KDL})`, [khMa]
);

module.exports = {
  listActiveSan, countActiveSan, listActiveKdl, countActiveKdl, findActiveSan, findActiveKdl,
  savedSanIds, savedKdlIds, listSavedSan, listSavedKdl, countSavedSan, countSavedKdl,
  saveSan, saveKdl, unsaveSan, unsaveKdl, listInvalidSan, listInvalidKdl, deleteInvalidSan, deleteInvalidKdl,
};
