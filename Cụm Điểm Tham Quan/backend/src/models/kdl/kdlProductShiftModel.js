const db = require('../../config/db');
const dvAutoStock = require('../common/dvAutoStockModel');
const dtqAutoStock = require('../common/dtqAutoStockModel');

const rows = async (sql, params, client = db) => (await client.query(sql, params)).rows;
const one = async (sql, params, client = db) => (await rows(sql, params, client))[0] || null;
const run = async (sql, params, client = db) => (await client.query(sql, params)).rowCount;

const listDvShifts = (dvkdlMa, client = db) =>
  rows(
    `SELECT k.kgpvkdl_ma, k.kgpvkdl_ten, k.kgpvkdl_batdau, k.kgpvkdl_ketthuc,
            k.kgpvkdl_mota, k.kgpvkdl_trangthai,
            EXISTS (SELECT 1 FROM chitietlichtrinh_dvkdl c WHERE c.kgpvkdl_ma = k.kgpvkdl_ma) AS da_phat_sinh_lich_trinh
     FROM khunggiophucvu k
     WHERE k.dvkdl_ma = $1
     ORDER BY k.kgpvkdl_batdau ASC, k.kgpvkdl_ma ASC`,
    [dvkdlMa],
    client
  );

const listDtqShifts = (dtqMa, client = db) =>
  rows(
    `SELECT k.kgpvkdl_ma, k.kgpvkdl_ten, k.kgpvkdl_batdau, k.kgpvkdl_ketthuc,
            k.kgpvkdl_mota, k.kgpvkdl_trangthai,
            EXISTS (SELECT 1 FROM chitietlichtrinh_dtq c WHERE c.kgpvkdl_ma = k.kgpvkdl_ma) AS da_phat_sinh_lich_trinh
     FROM khunggiophucvu k
     WHERE k.dtq_ma = $1
     ORDER BY k.kgpvkdl_batdau ASC, k.kgpvkdl_ma ASC`,
    [dtqMa],
    client
  );

const listOwnerShifts = (kind, productMa, client = db) =>
  kind === 'dv' ? listDvShifts(productMa, client) : listDtqShifts(productMa, client);

const insertForOwner = (kind, kgMa, kdlMa, productMa, data, client = db) =>
  one(
    `INSERT INTO khunggiophucvu (
       kgpvkdl_ma, kgpvkdl_ten, kgpvkdl_batdau, kgpvkdl_ketthuc,
       kgpvkdl_mota, kgpvkdl_trangthai, kdl_ma, dvkdl_ma, dtq_ma
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING kgpvkdl_ma`,
    [
      kgMa,
      data.kgpvkdl_ten,
      data.kgpvkdl_batdau,
      data.kgpvkdl_ketthuc,
      data.kgpvkdl_mota ?? null,
      data.kgpvkdl_trangthai !== false,
      kdlMa,
      kind === 'dv' ? productMa : null,
      kind === 'dtq' ? productMa : null,
    ],
    client
  );

const updateByMa = (kgMa, kdlMa, data, client = db) =>
  one(
    `UPDATE khunggiophucvu
     SET kgpvkdl_ten = $3, kgpvkdl_batdau = $4, kgpvkdl_ketthuc = $5,
         kgpvkdl_mota = $6, kgpvkdl_trangthai = $7
     WHERE kgpvkdl_ma = $1 AND kdl_ma = $2
     RETURNING kgpvkdl_ma`,
    [
      kgMa,
      kdlMa,
      data.kgpvkdl_ten,
      data.kgpvkdl_batdau,
      data.kgpvkdl_ketthuc,
      data.kgpvkdl_mota ?? null,
      data.kgpvkdl_trangthai !== false,
    ],
    client
  );

const deactivateByMa = (kgMa, kdlMa, client = db) =>
  run(
    `UPDATE khunggiophucvu SET kgpvkdl_trangthai = FALSE WHERE kgpvkdl_ma = $1 AND kdl_ma = $2`,
    [kgMa, kdlMa],
    client
  );

const deleteByMa = (kgMa, kdlMa, client = db) =>
  run(`DELETE FROM khunggiophucvu WHERE kgpvkdl_ma = $1 AND kdl_ma = $2`, [kgMa, kdlMa], client);

const seedOwnerStock = (kind, productMa, days = 90, client = db) =>
  kind === 'dv'
    ? dvAutoStock.seedShiftsWindow(productMa, days, client)
    : dtqAutoStock.seedShiftsWindow(productMa, days, client);

module.exports = {
  listOwnerShifts,
  insertForOwner,
  updateByMa,
  deactivateByMa,
  deleteByMa,
  seedOwnerStock,
};
