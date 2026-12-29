const db = require('../../config/db');

const FIELDS = `mgg_kdl_ma, mgg_kdl_ten, mgg_kdl_trangthai, mgg_kdl_hinhanh, mgg_kdl_mota,
  mgg_kdl_thoigianbatdau, mgg_kdl_thoigianketthuc, mgg_kdl_soluongconlai, mgg_kdl_tongthoigian,
  mgg_kdl_sotiengiamtoidamoilan, mgg_kdl_phantram, kdl_ma`;

const listByKdl = async (kdlMa, limit = null, offset = 0) => (await db.query(
  `SELECT v.mgg_kdl_ma, v.mgg_kdl_ten, v.mgg_kdl_trangthai, v.mgg_kdl_hinhanh, v.mgg_kdl_mota,
          v.mgg_kdl_thoigianbatdau, v.mgg_kdl_thoigianketthuc, v.mgg_kdl_soluongconlai,
          v.mgg_kdl_tongthoigian, v.mgg_kdl_sotiengiamtoidamoilan, v.mgg_kdl_phantram,
          v.kdl_ma,
          (SELECT COUNT(*)::int FROM kho_mggkdl_kh w WHERE w.mgg_kdl_ma = v.mgg_kdl_ma) AS luot_luu
   FROM magiamgiakhudulich v WHERE v.kdl_ma = $1
   ORDER BY v.mgg_kdl_thoigianbatdau DESC${limit ? ' LIMIT $2 OFFSET $3' : ''}`,
  limit ? [kdlMa, limit, offset] : [kdlMa]
)).rows;

const countByKdl = async (kdlMa) => Number((await db.query(
  `SELECT COUNT(*)::int AS total FROM magiamgiakhudulich WHERE kdl_ma = $1`, [kdlMa]
)).rows[0]?.total || 0);

const findOwned = async (ma, kdlMa) => (await db.query(
  `SELECT ${FIELDS} FROM magiamgiakhudulich WHERE mgg_kdl_ma = $1 AND kdl_ma = $2 LIMIT 1`,
  [ma, kdlMa]
)).rows[0] || null;

const insert = async (data, client = db) => (await client.query(
  `INSERT INTO magiamgiakhudulich (mgg_kdl_ma, mgg_kdl_ten, mgg_kdl_trangthai, mgg_kdl_hinhanh,
     mgg_kdl_mota, mgg_kdl_thoigianbatdau, mgg_kdl_thoigianketthuc, mgg_kdl_soluongconlai,
     mgg_kdl_tongthoigian, mgg_kdl_sotiengiamtoidamoilan, mgg_kdl_phantram, kdl_ma)
   VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
   RETURNING ${FIELDS}`,
  [
    data.mgg_kdl_ma, data.mgg_kdl_ten, data.mgg_kdl_trangthai, data.mgg_kdl_hinhanh,
    data.mgg_kdl_mota, data.mgg_kdl_thoigianbatdau, data.mgg_kdl_thoigianketthuc,
    data.mgg_kdl_soluongconlai, data.mgg_kdl_tongthoigian, data.mgg_kdl_sotiengiamtoidamoilan,
    data.mgg_kdl_phantram, data.kdl_ma,
  ]
)).rows[0];

const update = async (ma, kdlMa, data, client = db) => (await client.query(
  `UPDATE magiamgiakhudulich SET mgg_kdl_ten = $3, mgg_kdl_trangthai = $4, mgg_kdl_hinhanh = $5,
     mgg_kdl_mota = $6, mgg_kdl_thoigianbatdau = $7, mgg_kdl_thoigianketthuc = $8,
     mgg_kdl_soluongconlai = $9, mgg_kdl_tongthoigian = $10, mgg_kdl_sotiengiamtoidamoilan = $11,
     mgg_kdl_phantram = $12
   WHERE mgg_kdl_ma = $1 AND kdl_ma = $2
   RETURNING ${FIELDS}`,
  [
    ma, kdlMa, data.mgg_kdl_ten, data.mgg_kdl_trangthai, data.mgg_kdl_hinhanh, data.mgg_kdl_mota,
    data.mgg_kdl_thoigianbatdau, data.mgg_kdl_thoigianketthuc, data.mgg_kdl_soluongconlai,
    data.mgg_kdl_tongthoigian, data.mgg_kdl_sotiengiamtoidamoilan, data.mgg_kdl_phantram,
  ]
)).rows[0];

const remove = async (ma, kdlMa) => (await db.query(
  `DELETE FROM magiamgiakhudulich WHERE mgg_kdl_ma = $1 AND kdl_ma = $2 RETURNING mgg_kdl_ma`,
  [ma, kdlMa]
)).rows[0] || null;

const followerKh = async (kdlMa, client = db) => (await client.query(
  `SELECT kh_ma FROM kh_theodoi_kdl WHERE kdl_ma = $1`,
  [kdlMa]
)).rows;

const saverKh = async (ma, client = db) => (await client.query(
  `SELECT kh_ma FROM kho_mggkdl_kh WHERE mgg_kdl_ma = $1`,
  [ma]
)).rows;

const deleteSavers = async (ma, client = db) => (await client.query(
  `DELETE FROM kho_mggkdl_kh WHERE mgg_kdl_ma = $1 RETURNING kh_ma`,
  [ma]
)).rows;

module.exports = { listByKdl, countByKdl, findOwned, insert, update, remove, followerKh, saverKh, deleteSavers };
