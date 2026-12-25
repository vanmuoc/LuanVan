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

const listDiemThamQuan = (kdlMa, client = db) =>
  rows(
    `SELECT dtq.dtq_ma, dtq.dtq_ten, dtq.dtq_mota, dtq.dtq_sovetoidatrongngay,
            dtq.dmdtq_ma, dm.dmdtq_ten, dtq.kdv_ma, kdv.kdv_ten,
            dtq.ldtq_ma, l.ldtq_ten, dtq.ndv_ma, n.ndv_ten,
            (SELECT COUNT(*)::int FROM khunggio_dtq g WHERE g.dtq_ma = dtq.dtq_ma) AS so_khung_gio,
            (SELECT COUNT(*)::int FROM hinhanhdtq h WHERE h.dtq_ma = dtq.dtq_ma) AS so_anh,
            t.ttduyet_ma, t.ttduyet_ten, t.ctd_dtq_thoidiem
     FROM diem_tham_quan dtq
     JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
     JOIN khudichvu kdv ON kdv.kdv_ma = dtq.kdv_ma
     JOIN loaidiemthamquan l ON l.ldtq_ma = dtq.ldtq_ma
     JOIN nganhdichvu n ON n.ndv_ma = dtq.ndv_ma
     LEFT JOIN LATERAL (
       SELECT c.ttduyet_ma, s.ttduyet_ten, c.ctd_dtq_thoidiem
       FROM chitiet_ttd_dtq c
       JOIN trangthaiduyet s ON s.ttduyet_ma = c.ttduyet_ma
       WHERE c.dtq_ma = dtq.dtq_ma
       ORDER BY c.ctd_dtq_thoidiem DESC
       LIMIT 1
     ) t ON TRUE
     WHERE dm.kdl_ma = $1
     ORDER BY dtq.dtq_ten ASC
     LIMIT 500`,
    [kdlMa],
    client
  );

const findDiemThamQuan = (ma, kdlMa, client = db) =>
  one(
    `SELECT dtq.dtq_ma, dtq.dtq_ten, dtq.dtq_mota, dtq.dtq_sovetoidatrongngay,
            dtq.dmdtq_ma, dm.dmdtq_ten, dtq.kdv_ma, kdv.kdv_ten,
            dtq.ldtq_ma, l.ldtq_ten, dtq.ndv_ma, n.ndv_ten,
            t.ttduyet_ma, t.ttduyet_ten, t.ctd_dtq_thoidiem
     FROM diem_tham_quan dtq
     JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
     JOIN khudichvu kdv ON kdv.kdv_ma = dtq.kdv_ma
     JOIN loaidiemthamquan l ON l.ldtq_ma = dtq.ldtq_ma
     JOIN nganhdichvu n ON n.ndv_ma = dtq.ndv_ma
     LEFT JOIN LATERAL (
       SELECT c.ttduyet_ma, s.ttduyet_ten, c.ctd_dtq_thoidiem
       FROM chitiet_ttd_dtq c
       JOIN trangthaiduyet s ON s.ttduyet_ma = c.ttduyet_ma
       WHERE c.dtq_ma = dtq.dtq_ma
       ORDER BY c.ctd_dtq_thoidiem DESC
       LIMIT 1
     ) t ON TRUE
     WHERE dtq.dtq_ma = $1 AND dm.kdl_ma = $2
     LIMIT 1`,
    [ma, kdlMa],
    client
  );

const listKhungGioIds = (dtqMa, client = db) =>
  rows(`SELECT kgpvkdl_ma FROM khunggio_dtq WHERE dtq_ma = $1 ORDER BY kgpvkdl_ma ASC`, [dtqMa], client);

const insertDiemThamQuan = (ma, data, client = db) =>
  one(
    `INSERT INTO diem_tham_quan (dtq_ma, dtq_ten, dtq_mota, dtq_sovetoidatrongngay,
                                 dtq_luotxem, dtq_luotthich, dtq_luotmua, dmdtq_ma, kdv_ma, ldtq_ma, ndv_ma)
     VALUES ($1, $2, $3, $4, 0, 0, 0, $5, $6, $7, $8)
     RETURNING dtq_ma`,
    [ma, data.dtq_ten, data.dtq_mota, data.dtq_sovetoidatrongngay, data.dmdtq_ma, data.kdv_ma, data.ldtq_ma, data.ndv_ma],
    client
  );

const updateDiemThamQuan = (ma, data, client = db) =>
  one(
    `UPDATE diem_tham_quan
     SET dtq_ten = $2, dtq_mota = $3, dtq_sovetoidatrongngay = $4,
         dmdtq_ma = $5, kdv_ma = $6, ldtq_ma = $7, ndv_ma = $8
     WHERE dtq_ma = $1
     RETURNING dtq_ma`,
    [ma, data.dtq_ten, data.dtq_mota, data.dtq_sovetoidatrongngay, data.dmdtq_ma, data.kdv_ma, data.ldtq_ma, data.ndv_ma],
    client
  );

const deleteDiemThamQuan = (ma, kdlMa, client = db) =>
  run(
    `DELETE FROM diem_tham_quan dtq
     WHERE dtq.dtq_ma = $1
       AND EXISTS (
         SELECT 1 FROM danhmucdiemthamquan dm
         WHERE dm.dmdtq_ma = dtq.dmdtq_ma AND dm.kdl_ma = $2
       )`,
    [ma, kdlMa],
    client
  );

const replaceKhungGio = async (dtqMa, ids = [], client = db) => {
  await run(`DELETE FROM khunggio_dtq WHERE dtq_ma = $1`, [dtqMa], client);
  await run(
    `INSERT INTO khunggio_dtq (dtq_ma, kgpvkdl_ma) SELECT $1, k FROM unnest($2::varchar[]) AS k`,
    [dtqMa, ids],
    client
  );
};

const insertStatus = (dtqMa, ttduyetMa, noidung, client = db) =>
  run(
    `INSERT INTO chitiet_ttd_dtq (ctd_dtq_thoidiem, ctd_dtq_noidung, dtq_ma, ttduyet_ma)
     VALUES (NOW(), $3, $1, $2)`,
    [dtqMa, ttduyetMa, noidung],
    client
  );

module.exports = {
  listDiemThamQuan,
  findDiemThamQuan,
  listKhungGioIds,
  insertDiemThamQuan,
  updateDiemThamQuan,
  deleteDiemThamQuan,
  replaceKhungGio,
  insertStatus,
};
