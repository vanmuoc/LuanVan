const db = require('../../config/db');
const dvAutoStock = require('../common/dvAutoStockModel');
const dtqAutoStock = require('../common/dtqAutoStockModel');

const rows = async (sql, params, client = db) => (await client.query(sql, params)).rows;
const one = async (sql, params, client = db) => (await rows(sql, params, client))[0] || null;
const run = async (sql, params, client = db) => (await client.query(sql, params)).rowCount;

const KHUNG_GIO_SELECT = `SELECT k.kgpvkdl_ma, k.kgpvkdl_ten, k.kgpvkdl_batdau, k.kgpvkdl_ketthuc,
       k.kgpvkdl_mota, k.kgpvkdl_trangthai, k.dvkdl_ma, k.dtq_ma,
       dv.dvkdl_ten, dtq.dtq_ten,
       (EXISTS (SELECT 1 FROM chitietlichtrinh_dvkdl c WHERE c.kgpvkdl_ma = k.kgpvkdl_ma)
        OR EXISTS (SELECT 1 FROM chitietlichtrinh_dtq c2 WHERE c2.kgpvkdl_ma = k.kgpvkdl_ma)) AS da_phat_sinh_lich_trinh
FROM khunggiophucvu k
LEFT JOIN dichvu_kdl dv ON dv.dvkdl_ma = k.dvkdl_ma
LEFT JOIN diem_tham_quan dtq ON dtq.dtq_ma = k.dtq_ma`;

const listKhungGio = (kdlMa, client = db) =>
  rows(
    `${KHUNG_GIO_SELECT}
     WHERE k.kdl_ma = $1
     ORDER BY COALESCE(dv.dvkdl_ten, dtq.dtq_ten) ASC, k.kgpvkdl_batdau ASC, k.kgpvkdl_ma ASC
     LIMIT 500`,
    [kdlMa],
    client
  );

const findKhungGio = (kgMa, kdlMa, client = db) =>
  one(`${KHUNG_GIO_SELECT} WHERE k.kgpvkdl_ma = $1 AND k.kdl_ma = $2 LIMIT 1`, [kgMa, kdlMa], client);

const insertKhungGio = (ma, kdlMa, data, client = db) =>
  one(
    `INSERT INTO khunggiophucvu (
       kgpvkdl_ma, kgpvkdl_ten, kgpvkdl_batdau, kgpvkdl_ketthuc,
       kgpvkdl_mota, kgpvkdl_trangthai, kdl_ma, dvkdl_ma, dtq_ma
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING kgpvkdl_ma, kgpvkdl_ten, kgpvkdl_batdau, kgpvkdl_ketthuc, kgpvkdl_mota, kgpvkdl_trangthai, dvkdl_ma, dtq_ma`,
    [
      ma,
      data.kgpvkdl_ten,
      data.kgpvkdl_batdau,
      data.kgpvkdl_ketthuc,
      data.kgpvkdl_mota,
      data.kgpvkdl_trangthai,
      kdlMa,
      data.dvkdl_ma || null,
      data.dtq_ma || null,
    ],
    client
  );

const updateKhungGio = (ma, kdlMa, data, client = db) =>
  one(
    `UPDATE khunggiophucvu
     SET kgpvkdl_ten = $3, kgpvkdl_batdau = $4, kgpvkdl_ketthuc = $5, kgpvkdl_mota = $6, kgpvkdl_trangthai = $7
     WHERE kgpvkdl_ma = $1 AND kdl_ma = $2
     RETURNING kgpvkdl_ma, kgpvkdl_ten, kgpvkdl_batdau, kgpvkdl_ketthuc, kgpvkdl_mota, kgpvkdl_trangthai, dvkdl_ma, dtq_ma`,
    [ma, kdlMa, data.kgpvkdl_ten, data.kgpvkdl_batdau, data.kgpvkdl_ketthuc, data.kgpvkdl_mota, data.kgpvkdl_trangthai],
    client
  );

const deactivateKhungGio = (ma, kdlMa, client = db) =>
  one(
    `UPDATE khunggiophucvu SET kgpvkdl_trangthai = FALSE
     WHERE kgpvkdl_ma = $1 AND kdl_ma = $2
     RETURNING kgpvkdl_ma, kgpvkdl_trangthai`,
    [ma, kdlMa],
    client
  );

const deleteKhungGio = (ma, kdlMa, client = db) =>
  run(`DELETE FROM khunggiophucvu WHERE kgpvkdl_ma = $1 AND kdl_ma = $2`, [ma, kdlMa], client);

const countItineraryUsage = (kgMa, client = db) =>
  one(
    `SELECT
       (SELECT COUNT(*)::int FROM chitietlichtrinh_dvkdl WHERE kgpvkdl_ma = $1) AS so_dv,
       (SELECT COUNT(*)::int FROM chitietlichtrinh_dtq WHERE kgpvkdl_ma = $1) AS so_dtq`,
    [kgMa],
    client
  );

const countOtherActiveShifts = async (kgMa, dvkdlMa, dtqMa, client = db) => {
  const row = await one(
    `SELECT COUNT(*)::int AS so
     FROM khunggiophucvu
     WHERE kgpvkdl_ma <> $1
       AND kgpvkdl_trangthai = TRUE
       AND (($2::varchar IS NOT NULL AND dvkdl_ma = $2) OR ($3::varchar IS NOT NULL AND dtq_ma = $3))`,
    [kgMa, dvkdlMa || null, dtqMa || null],
    client
  );
  return Number(row?.so || 0);
};

const seedOwnerStock = (dvkdlMa, dtqMa, client = db) => {
  if (dvkdlMa) return dvAutoStock.seedShiftsWindow(dvkdlMa, 90, client);
  if (dtqMa) return dtqAutoStock.seedShiftsWindow(dtqMa, 90, client);
  return Promise.resolve(0);
};

// ===== phuphihuydonkdl =====
const listPhiHuy = (kdlMa, client = db) =>
  rows(
    `SELECT pphd_kdl_ma, pphd_kdl_ten, pphd_kdl_mota, pphd_kdl_thoigian, pphd_kdl_phantram, pphd_kdl_thoigiandoi
     FROM phuphihuydonkdl WHERE kdl_ma = $1
     ORDER BY pphd_kdl_thoigian DESC, pphd_kdl_ma DESC LIMIT 100`,
    [kdlMa],
    client
  );

const insertPhiHuy = (ma, kdlMa, data, client = db) =>
  one(
    `INSERT INTO phuphihuydonkdl (pphd_kdl_ma, pphd_kdl_ten, pphd_kdl_mota, pphd_kdl_thoigian, pphd_kdl_phantram, pphd_kdl_thoigiandoi, kdl_ma)
     VALUES ($1, $2, $3, NOW(), $4, $5, $6)
     RETURNING pphd_kdl_ma, pphd_kdl_ten, pphd_kdl_mota, pphd_kdl_thoigian, pphd_kdl_phantram, pphd_kdl_thoigiandoi`,
    [ma, data.pphd_kdl_ten, data.pphd_kdl_mota, data.pphd_kdl_phantram, data.pphd_kdl_thoigiandoi, kdlMa],
    client
  );

module.exports = {
  listKhungGio,
  findKhungGio,
  insertKhungGio,
  updateKhungGio,
  deactivateKhungGio,
  deleteKhungGio,
  countItineraryUsage,
  countOtherActiveShifts,
  seedOwnerStock,
  listPhiHuy,
  insertPhiHuy,
};
