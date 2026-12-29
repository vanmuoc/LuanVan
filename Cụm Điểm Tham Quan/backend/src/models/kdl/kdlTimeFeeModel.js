const db = require('../../config/db');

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

// ===== khunggiophucvu =====
const listKhungGio = (kdlMa, client = db) =>
  rows(
    `SELECT kgpvkdl_ma, kgpvkdl_ten, kgpvkdl_batdau, kgpvkdl_ketthuc, kgpvkdl_mota, kgpvkdl_trangthai
     FROM khunggiophucvu WHERE kdl_ma = $1
     ORDER BY kgpvkdl_batdau ASC, kgpvkdl_ten ASC LIMIT 500`,
    [kdlMa],
    client
  );

const findKhungGio = (kgMa, kdlMa, client = db) =>
  one(
    `SELECT kgpvkdl_ma, kgpvkdl_ten, kgpvkdl_batdau, kgpvkdl_ketthuc, kgpvkdl_mota, kgpvkdl_trangthai
     FROM khunggiophucvu WHERE kgpvkdl_ma = $1 AND kdl_ma = $2 LIMIT 1`,
    [kgMa, kdlMa],
    client
  );

const insertKhungGio = (ma, kdlMa, data, client = db) =>
  one(
    `INSERT INTO khunggiophucvu (kgpvkdl_ma, kgpvkdl_ten, kgpvkdl_batdau, kgpvkdl_ketthuc, kgpvkdl_mota, kgpvkdl_trangthai, kdl_ma)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING kgpvkdl_ma, kgpvkdl_ten, kgpvkdl_batdau, kgpvkdl_ketthuc, kgpvkdl_mota, kgpvkdl_trangthai`,
    [ma, data.kgpvkdl_ten, data.kgpvkdl_batdau, data.kgpvkdl_ketthuc, data.kgpvkdl_mota, data.kgpvkdl_trangthai, kdlMa],
    client
  );

const updateKhungGio = (ma, kdlMa, data, client = db) =>
  one(
    `UPDATE khunggiophucvu
     SET kgpvkdl_ten = $3, kgpvkdl_batdau = $4, kgpvkdl_ketthuc = $5, kgpvkdl_mota = $6, kgpvkdl_trangthai = $7
     WHERE kgpvkdl_ma = $1 AND kdl_ma = $2
     RETURNING kgpvkdl_ma, kgpvkdl_ten, kgpvkdl_batdau, kgpvkdl_ketthuc, kgpvkdl_mota, kgpvkdl_trangthai`,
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

const countKhungGioUsage = (kgMa, client = db) =>
  one(
    `SELECT
       (SELECT COUNT(*)::int FROM chitietlichtrinh_dvkdl WHERE kgpvkdl_ma = $1) AS so_dv,
       (SELECT COUNT(*)::int FROM chitietlichtrinh_dtq WHERE kgpvkdl_ma = $1) AS so_dtq,
       (
         (SELECT COUNT(*)::int FROM gia_dvkdl WHERE kgpvkdl_ma = $1) +
         (SELECT COUNT(*)::int FROM giathamquan WHERE kgpvkdl_ma = $1) +
         (SELECT COUNT(*)::int FROM dvkdl_tonngay WHERE kgpvkdl_ma = $1) +
         (SELECT COUNT(*)::int FROM dtq_tonngay WHERE kgpvkdl_ma = $1) +
         (SELECT COUNT(*)::int FROM khunggio_dvkdl WHERE kgpvkdl_ma = $1) +
         (SELECT COUNT(*)::int FROM khunggio_dtq WHERE kgpvkdl_ma = $1)
       ) AS so_phat_sinh_khac`,
    [kgMa],
    client
  );

const findProductsLosingLastShift = (kgMa, client = db) =>
  rows(
    `SELECT 'dịch vụ' AS loai, dv.dvkdl_ma AS ma, dv.dvkdl_ten AS ten
     FROM khunggio_dvkdl g
     JOIN dichvu_kdl dv ON dv.dvkdl_ma = g.dvkdl_ma
     WHERE g.kgpvkdl_ma = $1
       AND NOT EXISTS (
         SELECT 1 FROM khunggio_dvkdl g2
         JOIN khunggiophucvu k2 ON k2.kgpvkdl_ma = g2.kgpvkdl_ma
         WHERE g2.dvkdl_ma = g.dvkdl_ma AND g2.kgpvkdl_ma <> $1
           AND k2.kgpvkdl_trangthai = TRUE
       )
     UNION ALL
     SELECT 'điểm tham quan', dtq.dtq_ma, dtq.dtq_ten
     FROM khunggio_dtq g
     JOIN diem_tham_quan dtq ON dtq.dtq_ma = g.dtq_ma
     WHERE g.kgpvkdl_ma = $1
       AND NOT EXISTS (
         SELECT 1 FROM khunggio_dtq g2
         JOIN khunggiophucvu k2 ON k2.kgpvkdl_ma = g2.kgpvkdl_ma
         WHERE g2.dtq_ma = g.dtq_ma AND g2.kgpvkdl_ma <> $1
           AND k2.kgpvkdl_trangthai = TRUE
       )`,
    [kgMa], client
  );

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
  countKhungGioUsage, findProductsLosingLastShift, listPhiHuy,
  insertPhiHuy,
};
