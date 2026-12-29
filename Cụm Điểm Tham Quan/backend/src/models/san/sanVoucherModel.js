const db = require('../../config/db');

const FIELDS = `mgg_san_ma, mgg_san_ten, mgg_san_mota, mgg_san_hinhanh, mgg_san_video,
  mgg_san_trangthai, mgg_san_thoidiembatdau, mgg_san_thoidiemketthuc, mgg_san_giatridontoithieu,
  mgg_san_soluongconlai, mgg_san_phantramgiam, stmdtdl_ma`;

const listBySan = async (stmdtdlMa, limit = null, offset = 0) => (await db.query(
  `SELECT v.mgg_san_ma, v.mgg_san_ten, v.mgg_san_mota, v.mgg_san_hinhanh, v.mgg_san_video,
          v.mgg_san_trangthai, v.mgg_san_thoidiembatdau, v.mgg_san_thoidiemketthuc,
          v.mgg_san_giatridontoithieu, v.mgg_san_soluongconlai, v.mgg_san_phantramgiam,
          v.stmdtdl_ma,
          (SELECT COUNT(*)::int FROM kho_mggs_kh w WHERE w.mgg_san_ma = v.mgg_san_ma) AS luot_luu
   FROM magiamgiasan v WHERE v.stmdtdl_ma = $1
   ORDER BY v.mgg_san_thoidiembatdau DESC${limit ? ' LIMIT $2 OFFSET $3' : ''}`,
  limit ? [stmdtdlMa, limit, offset] : [stmdtdlMa]
)).rows;

const countBySan = async (stmdtdlMa) => Number((await db.query(
  `SELECT COUNT(*)::int AS total FROM magiamgiasan WHERE stmdtdl_ma = $1`, [stmdtdlMa]
)).rows[0]?.total || 0);

const findOwned = async (ma, stmdtdlMa) => (await db.query(
  `SELECT ${FIELDS} FROM magiamgiasan WHERE mgg_san_ma = $1 AND stmdtdl_ma = $2 LIMIT 1`,
  [ma, stmdtdlMa]
)).rows[0] || null;

const insert = async (data, client = db) => (await client.query(
  `INSERT INTO magiamgiasan (mgg_san_ma, mgg_san_ten, mgg_san_mota, mgg_san_hinhanh, mgg_san_video,
     mgg_san_trangthai, mgg_san_thoidiembatdau, mgg_san_thoidiemketthuc, mgg_san_giatridontoithieu,
     mgg_san_soluongconlai, mgg_san_phantramgiam, stmdtdl_ma)
   VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
   RETURNING ${FIELDS}`,
  [
    data.mgg_san_ma, data.mgg_san_ten, data.mgg_san_mota, data.mgg_san_hinhanh, data.mgg_san_video,
    data.mgg_san_trangthai, data.mgg_san_thoidiembatdau, data.mgg_san_thoidiemketthuc,
    data.mgg_san_giatridontoithieu, data.mgg_san_soluongconlai, data.mgg_san_phantramgiam,
    data.stmdtdl_ma,
  ]
)).rows[0];

const update = async (ma, stmdtdlMa, data, client = db) => (await client.query(
  `UPDATE magiamgiasan SET mgg_san_ten = $3, mgg_san_mota = $4, mgg_san_hinhanh = $5,
     mgg_san_video = $6, mgg_san_trangthai = $7, mgg_san_thoidiembatdau = $8,
     mgg_san_thoidiemketthuc = $9, mgg_san_giatridontoithieu = $10, mgg_san_soluongconlai = $11,
     mgg_san_phantramgiam = $12
   WHERE mgg_san_ma = $1 AND stmdtdl_ma = $2
   RETURNING ${FIELDS}`,
  [
    ma, stmdtdlMa, data.mgg_san_ten, data.mgg_san_mota, data.mgg_san_hinhanh, data.mgg_san_video,
    data.mgg_san_trangthai, data.mgg_san_thoidiembatdau, data.mgg_san_thoidiemketthuc,
    data.mgg_san_giatridontoithieu, data.mgg_san_soluongconlai, data.mgg_san_phantramgiam,
  ]
)).rows[0];

const remove = async (ma, stmdtdlMa) => (await db.query(
  `DELETE FROM magiamgiasan WHERE mgg_san_ma = $1 AND stmdtdl_ma = $2 RETURNING mgg_san_ma`,
  [ma, stmdtdlMa]
)).rows[0] || null;

const allKh = async (client = db) => (await client.query(
  `SELECT kh_ma FROM khachhang`
)).rows;

const saverKh = async (ma, client = db) => (await client.query(
  `SELECT kh_ma FROM kho_mggs_kh WHERE mgg_san_ma = $1`,
  [ma]
)).rows;

const deleteSavers = async (ma, client = db) => (await client.query(
  `DELETE FROM kho_mggs_kh WHERE mgg_san_ma = $1 RETURNING kh_ma`,
  [ma]
)).rows;

module.exports = { listBySan, countBySan, findOwned, insert, update, remove, allKh, saverKh, deleteSavers };
