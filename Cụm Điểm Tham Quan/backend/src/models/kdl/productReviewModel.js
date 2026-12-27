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

// ===== 5 chốt kiểm tra trước khi KDL gửi duyệt =====
const latestDvStatus = (ma, client = db) =>
  one(
    `SELECT c.ttduyet_ma, c.ct_tt_duyet_dvkdl_noidung AS noidung
     FROM chitiet_tt_duyet_dvkdl c
     WHERE c.dvkdl_ma = $1
     ORDER BY c.ct_tt_duyet_dvkdl_thoidiem DESC
     LIMIT 1`,
    [ma],
    client
  );

const latestDtqStatus = (ma, client = db) =>
  one(
    `SELECT c.ttduyet_ma, c.ctd_dtq_noidung AS noidung
     FROM chitiet_ttd_dtq c
     WHERE c.dtq_ma = $1
     ORDER BY c.ctd_dtq_thoidiem DESC
     LIMIT 1`,
    [ma],
    client
  );

const countKdlSepayDefault = async (kdlMa, client = db) => {
  const row = await one(
    `SELECT COUNT(*)::int AS so
     FROM thongtinnhantien_kdl
     WHERE kdl_ma = $1 AND ttnt_kdl_macdinh = TRUE AND ttnt_kdl_webhook_secret IS NOT NULL`,
    [kdlMa],
    client
  );
  return row ? row.so : 0;
};

const countKdlCancelPolicy = async (kdlMa, client = db) => {
  const row = await one(
    `SELECT COUNT(*)::int AS so FROM phuphihuydonkdl WHERE kdl_ma = $1`,
    [kdlMa],
    client
  );
  return row ? row.so : 0;
};

const countNganhFee = async (ndvMa, client = db) => {
  const row = await one(
    `SELECT COUNT(*)::int AS so FROM phichieckhausan WHERE ndv_ma = $1 AND pcks_thoidiem <= NOW()`,
    [ndvMa],
    client
  );
  return row ? row.so : 0;
};

const readyDv = (ma, client = db) =>
  one(
    `SELECT
       (SELECT COUNT(*)::int FROM hinhanhdvkdl h WHERE h.dvkdl_ma = $1) AS so_anh,
       (SELECT COUNT(*)::int FROM khunggio_dvkdl g
          JOIN khunggiophucvu k ON k.kgpvkdl_ma = g.kgpvkdl_ma
          WHERE g.dvkdl_ma = $1 AND k.kgpvkdl_trangthai = TRUE) AS so_khung_gio,
       (SELECT COUNT(*)::int FROM gia_dvkdl g WHERE g.dvkdl_ma = $1) AS so_gia`,
    [ma],
    client
  );

const readyDtq = (ma, client = db) =>
  one(
    `SELECT
       (SELECT COUNT(*)::int FROM hinhanhdtq h WHERE h.dtq_ma = $1) AS so_anh,
       (SELECT COUNT(*)::int FROM khunggio_dtq g
          JOIN khunggiophucvu k ON k.kgpvkdl_ma = g.kgpvkdl_ma
          WHERE g.dtq_ma = $1 AND k.kgpvkdl_trangthai = TRUE) AS so_khung_gio,
       (SELECT COUNT(*)::int FROM giathamquan g WHERE g.dtq_ma = $1) AS so_gia`,
    [ma],
    client
  );

const insertDvStatus = (ma, ttduyetMa, noidung, client = db) =>
  run(
    `INSERT INTO chitiet_tt_duyet_dvkdl (ct_tt_duyet_dvkdl_thoidiem, ct_tt_duyet_dvkdl_noidung, dvkdl_ma, ttduyet_ma)
     VALUES (NOW(), $3, $1, $2)`,
    [ma, ttduyetMa, noidung],
    client
  );

const insertDtqStatus = (ma, ttduyetMa, noidung, client = db) =>
  run(
    `INSERT INTO chitiet_ttd_dtq (ctd_dtq_thoidiem, ctd_dtq_noidung, dtq_ma, ttduyet_ma)
     VALUES (NOW(), $3, $1, $2)`,
    [ma, ttduyetMa, noidung],
    client
  );

module.exports = {
  latestDvStatus,
  latestDtqStatus,
  countKdlSepayDefault,
  countKdlCancelPolicy,
  countNganhFee,
  readyDv,
  readyDtq,
  insertDvStatus,
  insertDtqStatus,
};
