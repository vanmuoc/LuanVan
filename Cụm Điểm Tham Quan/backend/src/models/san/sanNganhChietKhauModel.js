const db = require('../../config/db');
const feeModel = require('./sanNganhChietKhauFeeModel');

async function rows(sql, params, client) {
  const res = await client.query(sql, params);
  return res.rows;
}

async function one(sql, params, client) {
  const list = await rows(sql, params, client);
  return list[0] || null;
}

async function run(sql, params, client) {
  const res = await client.query(sql, params);
  return res.rowCount;
}

const listNganh = (client = db) =>
  rows(
    `SELECT n.ndv_ma, n.ndv_ten, n.ndv_mota, n.ndv_icon, n.ndv_ma_cha,
            (SELECT COUNT(*)::int FROM nganhdichvu c WHERE c.ndv_ma_cha = n.ndv_ma) AS so_con,
            hien.pcks_phantram AS pcks_phantram_hien_hanh,
            hien.pcks_thoidiem AS pcks_thoidiem_hien_hanh,
            sap.pcks_phantram AS pcks_phantram_sap_ap_dung,
            sap.pcks_thoidiem AS pcks_thoidiem_sap_ap_dung
     FROM nganhdichvu n
     LEFT JOIN LATERAL (
       SELECT pcks_phantram, pcks_thoidiem
       FROM phichieckhausan
       WHERE ndv_ma = n.ndv_ma AND pcks_thoidiem <= NOW()
       ORDER BY pcks_thoidiem DESC
       LIMIT 1
     ) hien ON TRUE
     LEFT JOIN LATERAL (
       SELECT pcks_phantram, pcks_thoidiem
       FROM phichieckhausan
       WHERE ndv_ma = n.ndv_ma AND pcks_thoidiem > NOW()
       ORDER BY pcks_thoidiem ASC
       LIMIT 1
     ) sap ON TRUE
     ORDER BY n.ndv_ten ASC
     LIMIT 1000`,
    [],
    client
  );

const findNganh = (ma, client = db) =>
  one(
    `SELECT ndv_ma, ndv_ten, ndv_mota, ndv_icon, ndv_ma_cha
     FROM nganhdichvu WHERE ndv_ma = $1 LIMIT 1`,
    [ma],
    client
  );

const findNganhByTen = (ten, excludeMa, client = db) =>
  one(
    `SELECT ndv_ma, ndv_ten FROM nganhdichvu
     WHERE LOWER(ndv_ten) = LOWER($1) AND ($2::varchar IS NULL OR ndv_ma <> $2)
     LIMIT 1`,
    [ten, excludeMa || null],
    client
  );

const countChildren = async (ma, client = db) => {
  const row = await one(`SELECT COUNT(*)::int AS so_con FROM nganhdichvu WHERE ndv_ma_cha = $1`, [ma], client);
  return row ? row.so_con : 0;
};

const listDescendants = async (ma, client = db) => {
  const list = await rows(
    `WITH RECURSIVE sub AS (
       SELECT ndv_ma FROM nganhdichvu WHERE ndv_ma_cha = $1
       UNION ALL
       SELECT c.ndv_ma FROM nganhdichvu c JOIN sub s ON c.ndv_ma_cha = s.ndv_ma
     )
     SELECT ndv_ma FROM sub`,
    [ma],
    client
  );
  return list.map((row) => row.ndv_ma);
};

const countUsage = (ma, client = db) =>
  one(
    `SELECT
       (SELECT COUNT(*)::int FROM phichieckhausan WHERE ndv_ma = $1) AS so_phi,
       (SELECT COUNT(*)::int FROM dichvu_kdl WHERE ndv_ma = $1) AS so_dv,
       (SELECT COUNT(*)::int FROM diem_tham_quan WHERE ndv_ma = $1) AS so_dtq`,
    [ma],
    client
  );

const insertNganh = (ma, data, client = db) =>
  one(
    `INSERT INTO nganhdichvu (ndv_ma, ndv_ten, ndv_mota, ndv_icon, ndv_ma_cha)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ndv_ma, ndv_ten, ndv_mota, ndv_icon, ndv_ma_cha`,
    [ma, data.ndv_ten, data.ndv_mota, data.ndv_icon, data.ndv_ma_cha],
    client
  );

const updateNganh = (ma, data, client = db) =>
  one(
    `UPDATE nganhdichvu SET ndv_ten = $2, ndv_mota = $3, ndv_icon = $4, ndv_ma_cha = $5
     WHERE ndv_ma = $1
     RETURNING ndv_ma, ndv_ten, ndv_mota, ndv_icon, ndv_ma_cha`,
    [ma, data.ndv_ten, data.ndv_mota, data.ndv_icon, data.ndv_ma_cha],
    client
  );

const deleteNganh = (ma, client = db) => run(`DELETE FROM nganhdichvu WHERE ndv_ma = $1`, [ma], client);

// Ủy quyền cho model phí để giữ trần dòng; service gọi qua đây (dễ mock khi test).
const listChietKhau = (ndvMa, client = db) => feeModel.listChietKhau(ndvMa, client);

const insertChietKhau = (ndvMa, stmdtdlMa, phantram, thoidiem, client = db) =>
  feeModel.insertChietKhau(ndvMa, stmdtdlMa, phantram, thoidiem, client);

module.exports = {
  listNganh,
  findNganh,
  findNganhByTen,
  countChildren,
  listDescendants,
  countUsage,
  insertNganh,
  updateNganh,
  deleteNganh,
  listChietKhau,
  insertChietKhau,
};
