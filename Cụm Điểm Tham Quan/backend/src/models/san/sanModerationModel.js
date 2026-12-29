const db = require('../../config/db');

const rows = async (sql, params, client = db) => (await client.query(sql, params)).rows;
const one = async (sql, params, client = db) => (await rows(sql, params, client))[0] || null;
const run = async (sql, params, client = db) => (await client.query(sql, params)).rowCount;

const STATUS_JOIN_DV = `LEFT JOIN LATERAL (
  SELECT c.ttduyet_ma, c.ct_tt_duyet_dvkdl_thoidiem AS thoidiem, c.ct_tt_duyet_dvkdl_noidung AS noidung
  FROM chitiet_tt_duyet_dvkdl c
  WHERE c.dvkdl_ma = dv.dvkdl_ma
  ORDER BY c.ct_tt_duyet_dvkdl_thoidiem DESC
  LIMIT 1
) t ON TRUE
LEFT JOIN trangthaiduyet s ON s.ttduyet_ma = t.ttduyet_ma`;

const STATUS_JOIN_DTQ = `LEFT JOIN LATERAL (
  SELECT c.ttduyet_ma, c.ctd_dtq_thoidiem AS thoidiem, c.ctd_dtq_noidung AS noidung
  FROM chitiet_ttd_dtq c
  WHERE c.dtq_ma = dtq.dtq_ma
  ORDER BY c.ctd_dtq_thoidiem DESC
  LIMIT 1
) t ON TRUE
LEFT JOIN trangthaiduyet s ON s.ttduyet_ma = t.ttduyet_ma`;

const DV_SELECT = `SELECT dv.dvkdl_ma, dv.dvkdl_ten, dv.dvkdl_mota, dv.dvkdl_sovetoidatrongngay,
       dm.kdl_ma, kdl.kdl_ten,
       t.ttduyet_ma, s.ttduyet_ten, t.thoidiem, t.noidung
FROM dichvu_kdl dv
JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
${STATUS_JOIN_DV}`;

const DTQ_SELECT = `SELECT dtq.dtq_ma, dtq.dtq_ten, dtq.dtq_mota, dtq.dtq_sovetoidatrongngay,
       dm.kdl_ma, kdl.kdl_ten,
       t.ttduyet_ma, s.ttduyet_ten, t.thoidiem, t.noidung
FROM diem_tham_quan dtq
JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
${STATUS_JOIN_DTQ}`;

const listDichVu = (client = db) =>
  rows(`${DV_SELECT} ORDER BY t.thoidiem DESC NULLS LAST, dv.dvkdl_ten ASC LIMIT 500`, [], client);

const listDichVuPage = (trangThai, limit, offset, client = db) => rows(
  `${DV_SELECT} WHERE ($1::text IS NULL OR COALESCE(t.ttduyet_ma, 'CHUA_GUI_DUYET') = $1)
   ORDER BY t.thoidiem DESC NULLS LAST, dv.dvkdl_ten ASC LIMIT $2 OFFSET $3`,
  [trangThai, limit, offset], client
);

const countDichVuByStatus = (client = db) => rows(
  `SELECT COALESCE(t.ttduyet_ma, 'CHUA_GUI_DUYET') AS ttduyet_ma, COUNT(*)::int AS total
   FROM dichvu_kdl dv ${STATUS_JOIN_DV} GROUP BY 1`,
  [], client
);

const listDiemThamQuan = (client = db) =>
  rows(`${DTQ_SELECT} ORDER BY t.thoidiem DESC NULLS LAST, dtq.dtq_ten ASC LIMIT 500`, [], client);

const listDiemThamQuanPage = (trangThai, limit, offset, client = db) => rows(
  `${DTQ_SELECT} WHERE ($1::text IS NULL OR COALESCE(t.ttduyet_ma, 'CHUA_GUI_DUYET') = $1)
   ORDER BY t.thoidiem DESC NULLS LAST, dtq.dtq_ten ASC LIMIT $2 OFFSET $3`,
  [trangThai, limit, offset], client
);

const countDiemThamQuanByStatus = (client = db) => rows(
  `SELECT COALESCE(t.ttduyet_ma, 'CHUA_GUI_DUYET') AS ttduyet_ma, COUNT(*)::int AS total
   FROM diem_tham_quan dtq ${STATUS_JOIN_DTQ} GROUP BY 1`,
  [], client
);

const findDichVu = (ma, client = db) => one(`${DV_SELECT} WHERE dv.dvkdl_ma = $1 LIMIT 1`, [ma], client);
const findDiemThamQuan = (ma, client = db) => one(`${DTQ_SELECT} WHERE dtq.dtq_ma = $1 LIMIT 1`, [ma], client);

const insertDichVuStatus = (ma, ttduyetMa, noidung, client = db) => run(
  `INSERT INTO chitiet_tt_duyet_dvkdl (ct_tt_duyet_dvkdl_thoidiem, ct_tt_duyet_dvkdl_noidung, dvkdl_ma, ttduyet_ma)
   VALUES (NOW(), $3, $1, $2)`,
  [ma, ttduyetMa, noidung], client
);

const insertDiemThamQuanStatus = (ma, ttduyetMa, noidung, client = db) => run(
  `INSERT INTO chitiet_ttd_dtq (ctd_dtq_thoidiem, ctd_dtq_noidung, dtq_ma, ttduyet_ma)
   VALUES (NOW(), $3, $1, $2)`,
  [ma, ttduyetMa, noidung], client
);

module.exports = {
  listDichVu, listDichVuPage, countDichVuByStatus,
  listDiemThamQuan, listDiemThamQuanPage, countDiemThamQuanByStatus,
  findDichVu, findDiemThamQuan, insertDichVuStatus, insertDiemThamQuanStatus,
};
