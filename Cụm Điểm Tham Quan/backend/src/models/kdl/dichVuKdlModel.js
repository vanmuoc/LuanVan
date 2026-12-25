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

const listDichVu = (kdlMa, client = db) =>
  rows(
    `SELECT dv.dvkdl_ma, dv.dvkdl_ten, dv.dvkdl_mota, dv.dvkdl_sovetoidatrongngay,
            dv.dmdvkdl_ma, dm.dmdvkdl_ten, dv.ldvkql_ma, l.ldvkql_ten, dv.ndv_ma, n.ndv_ten,
            (SELECT COUNT(*)::int FROM kdv_dichvu k WHERE k.dvkdl_ma = dv.dvkdl_ma) AS so_khu,
            (SELECT COUNT(*)::int FROM khunggio_dvkdl g WHERE g.dvkdl_ma = dv.dvkdl_ma) AS so_khung_gio,
            (SELECT COUNT(*)::int FROM hinhanhdvkdl h WHERE h.dvkdl_ma = dv.dvkdl_ma) AS so_anh,
            t.ttduyet_ma, t.ttduyet_ten, t.ct_tt_duyet_dvkdl_thoidiem
     FROM dichvu_kdl dv
     JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
     JOIN nganhdichvu n ON n.ndv_ma = dv.ndv_ma
     LEFT JOIN loaidichvukdl l ON l.ldvkql_ma = dv.ldvkql_ma
     LEFT JOIN LATERAL (
       SELECT c.ttduyet_ma, s.ttduyet_ten, c.ct_tt_duyet_dvkdl_thoidiem
       FROM chitiet_tt_duyet_dvkdl c
       JOIN trangthaiduyet s ON s.ttduyet_ma = c.ttduyet_ma
       WHERE c.dvkdl_ma = dv.dvkdl_ma
       ORDER BY c.ct_tt_duyet_dvkdl_thoidiem DESC
       LIMIT 1
     ) t ON TRUE
     WHERE dm.kdl_ma = $1
     ORDER BY dv.dvkdl_ten ASC
     LIMIT 500`,
    [kdlMa],
    client
  );

const findDichVu = (ma, kdlMa, client = db) =>
  one(
    `SELECT dv.dvkdl_ma, dv.dvkdl_ten, dv.dvkdl_mota, dv.dvkdl_sovetoidatrongngay,
            dv.dmdvkdl_ma, dm.dmdvkdl_ten, dv.ldvkql_ma, l.ldvkql_ten, dv.ndv_ma, n.ndv_ten,
            t.ttduyet_ma, t.ttduyet_ten, t.ct_tt_duyet_dvkdl_thoidiem
     FROM dichvu_kdl dv
     JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
     JOIN nganhdichvu n ON n.ndv_ma = dv.ndv_ma
     LEFT JOIN loaidichvukdl l ON l.ldvkql_ma = dv.ldvkql_ma
     LEFT JOIN LATERAL (
       SELECT c.ttduyet_ma, s.ttduyet_ten, c.ct_tt_duyet_dvkdl_thoidiem
       FROM chitiet_tt_duyet_dvkdl c
       JOIN trangthaiduyet s ON s.ttduyet_ma = c.ttduyet_ma
       WHERE c.dvkdl_ma = dv.dvkdl_ma
       ORDER BY c.ct_tt_duyet_dvkdl_thoidiem DESC
       LIMIT 1
     ) t ON TRUE
     WHERE dv.dvkdl_ma = $1 AND dm.kdl_ma = $2
     LIMIT 1`,
    [ma, kdlMa],
    client
  );

const listKdvIds = (dvkdlMa, client = db) =>
  rows(`SELECT kdv_ma FROM kdv_dichvu WHERE dvkdl_ma = $1 ORDER BY kdv_ma ASC`, [dvkdlMa], client);

const listKhungGioIds = (dvkdlMa, client = db) =>
  rows(`SELECT kgpvkdl_ma FROM khunggio_dvkdl WHERE dvkdl_ma = $1 ORDER BY kgpvkdl_ma ASC`, [dvkdlMa], client);

const insertDichVu = (ma, data, client = db) =>
  one(
    `INSERT INTO dichvu_kdl (dvkdl_ma, dvkdl_ten, dvkdl_mota, dvkdl_sovetoidatrongngay,
                             dvkdl_luotxem, dvkdl_luotthich, dvkdl_luotmua, dmdvkdl_ma, ldvkql_ma, ndv_ma)
     VALUES ($1, $2, $3, $4, 0, 0, 0, $5, $6, $7)
     RETURNING dvkdl_ma`,
    [ma, data.dvkdl_ten, data.dvkdl_mota, data.dvkdl_sovetoidatrongngay, data.dmdvkdl_ma, data.ldvkql_ma, data.ndv_ma],
    client
  );

const updateDichVu = (ma, data, client = db) =>
  one(
    `UPDATE dichvu_kdl
     SET dvkdl_ten = $2, dvkdl_mota = $3, dvkdl_sovetoidatrongngay = $4,
         dmdvkdl_ma = $5, ldvkql_ma = $6, ndv_ma = $7
     WHERE dvkdl_ma = $1
     RETURNING dvkdl_ma`,
    [ma, data.dvkdl_ten, data.dvkdl_mota, data.dvkdl_sovetoidatrongngay, data.dmdvkdl_ma, data.ldvkql_ma, data.ndv_ma],
    client
  );

const deleteDichVu = (ma, kdlMa, client = db) =>
  run(
    `DELETE FROM dichvu_kdl dv
     WHERE dv.dvkdl_ma = $1
       AND EXISTS (SELECT 1 FROM danhmucdv_kdl dm WHERE dm.dmdvkdl_ma = dv.dmdvkdl_ma AND dm.kdl_ma = $2)`,
    [ma, kdlMa],
    client
  );

const replaceKdv = async (dvkdlMa, ids = [], client = db) => {
  await run(`DELETE FROM kdv_dichvu WHERE dvkdl_ma = $1`, [dvkdlMa], client);
  await run(`INSERT INTO kdv_dichvu (dvkdl_ma, kdv_ma) SELECT $1, k FROM unnest($2::varchar[]) AS k`, [dvkdlMa, ids], client);
};

const replaceKhungGio = async (dvkdlMa, ids = [], client = db) => {
  await run(`DELETE FROM khunggio_dvkdl WHERE dvkdl_ma = $1`, [dvkdlMa], client);
  await run(
    `INSERT INTO khunggio_dvkdl (dvkdl_ma, kgpvkdl_ma) SELECT $1, k FROM unnest($2::varchar[]) AS k`,
    [dvkdlMa, ids],
    client
  );
};

const insertStatus = (dvkdlMa, ttduyetMa, noidung, client = db) =>
  run(
    `INSERT INTO chitiet_tt_duyet_dvkdl (ct_tt_duyet_dvkdl_thoidiem, ct_tt_duyet_dvkdl_noidung, dvkdl_ma, ttduyet_ma)
     VALUES (NOW(), $3, $1, $2)`,
    [dvkdlMa, ttduyetMa, noidung],
    client
  );

module.exports = {
  listDichVu,
  findDichVu,
  listKdvIds,
  listKhungGioIds,
  insertDichVu,
  updateDichVu,
  deleteDichVu,
  replaceKdv,
  replaceKhungGio,
  insertStatus,
};
