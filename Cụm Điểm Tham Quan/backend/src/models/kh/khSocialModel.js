const db = require('../../config/db');
const { DV_SELECT, DTQ_SELECT, KDL_SELECT } = require('./khSocialSelect');

const rows = async (sql, params, client = db) => (await client.query(sql, params)).rows;
const one = async (sql, params, client = db) => (await rows(sql, params, client))[0] || null;

const findDichVu = (ma, khMa) => one(
  `SELECT dv.dvkdl_ma, dv.dvkdl_ten, dv.dvkdl_luotthich AS count, s.ttduyet_ma,
          EXISTS (SELECT 1 FROM thich_dvkdl t WHERE t.dvkdl_ma = dv.dvkdl_ma AND t.kh_ma = $2) AS active
   FROM dichvu_kdl dv
   JOIN LATERAL (
     SELECT c.ttduyet_ma FROM chitiet_tt_duyet_dvkdl c
     WHERE c.dvkdl_ma = dv.dvkdl_ma ORDER BY c.ct_tt_duyet_dvkdl_thoidiem DESC LIMIT 1
   ) s ON TRUE
   WHERE dv.dvkdl_ma = $1 LIMIT 1`,
  [ma, khMa]
);

const findDiemThamQuan = (ma, khMa) => one(
  `SELECT dtq.dtq_ma, dtq.dtq_ten, dtq.dtq_luotthich AS count, s.ttduyet_ma,
          EXISTS (SELECT 1 FROM thich_dtq t WHERE t.dtq_ma = dtq.dtq_ma AND t.kh_ma = $2) AS active
   FROM diem_tham_quan dtq
   JOIN LATERAL (
     SELECT c.ttduyet_ma FROM chitiet_ttd_dtq c
     WHERE c.dtq_ma = dtq.dtq_ma ORDER BY c.ctd_dtq_thoidiem DESC LIMIT 1
   ) s ON TRUE
   WHERE dtq.dtq_ma = $1 LIMIT 1`,
  [ma, khMa]
);

const findKhuDuLich = (ma, khMa) => one(
  `SELECT kdl.kdl_ma, kdl.kdl_ten, kdl.kdl_theodoi AS count,
          EXISTS (SELECT 1 FROM kh_theodoi_kdl t WHERE t.kdl_ma = kdl.kdl_ma AND t.kh_ma = $2) AS active
   FROM khudulich kdl WHERE kdl.kdl_ma = $1 LIMIT 1`,
  [ma, khMa]
);

const toggleDichVu = (ma, khMa, active, client = db) => client.query(
  active
    ? `INSERT INTO thich_dvkdl (dvkdl_ma, kh_ma) VALUES ($1, $2) ON CONFLICT DO NOTHING`
    : `DELETE FROM thich_dvkdl WHERE dvkdl_ma = $1 AND kh_ma = $2`,
  [ma, khMa]
);

const toggleDiemThamQuan = (ma, khMa, active, client = db) => client.query(
  active
    ? `INSERT INTO thich_dtq (dtq_ma, kh_ma) VALUES ($1, $2) ON CONFLICT DO NOTHING`
    : `DELETE FROM thich_dtq WHERE dtq_ma = $1 AND kh_ma = $2`,
  [ma, khMa]
);

const toggleKhuDuLich = (ma, khMa, active, client = db) => client.query(
  active
    ? `INSERT INTO kh_theodoi_kdl (kdl_ma, kh_ma) VALUES ($1, $2) ON CONFLICT DO NOTHING`
    : `DELETE FROM kh_theodoi_kdl WHERE kdl_ma = $1 AND kh_ma = $2`,
  [ma, khMa]
);

const syncDichVu = (ma, client = db) => one(
  `UPDATE dichvu_kdl SET dvkdl_luotthich = (SELECT COUNT(*)::int FROM thich_dvkdl WHERE dvkdl_ma = $1)
   WHERE dvkdl_ma = $1 RETURNING dvkdl_luotthich AS count`,
  [ma], client
);

const syncDiemThamQuan = (ma, client = db) => one(
  `UPDATE diem_tham_quan SET dtq_luotthich = (SELECT COUNT(*)::int FROM thich_dtq WHERE dtq_ma = $1)
   WHERE dtq_ma = $1 RETURNING dtq_luotthich AS count`,
  [ma], client
);

const syncKhuDuLich = (ma, client = db) => one(
  `UPDATE khudulich SET kdl_theodoi = (SELECT COUNT(*)::int FROM kh_theodoi_kdl WHERE kdl_ma = $1)
   WHERE kdl_ma = $1 RETURNING kdl_theodoi AS count`,
  [ma], client
);

const listLikedDichVu = (khMa, limit = null, offset = 0) => (
  limit ? rows(`${DV_SELECT} LIMIT $2 OFFSET $3`, [khMa, limit, offset]) : rows(DV_SELECT, [khMa])
);
const listLikedDiemThamQuan = (khMa, limit = null, offset = 0) => (
  limit ? rows(`${DTQ_SELECT} LIMIT $2 OFFSET $3`, [khMa, limit, offset]) : rows(DTQ_SELECT, [khMa])
);
const listFollowedKhuDuLich = (khMa, limit = null, offset = 0) => (
  limit ? rows(`${KDL_SELECT} LIMIT $2 OFFSET $3`, [khMa, limit, offset]) : rows(KDL_SELECT, [khMa])
);

// Đếm đúng tập hiển thị: DV/DTQ chỉ tính mục đã duyệt (khớp LATERAL trong SELECT).
const countRows = async (sql, khMa) => Number((await one(sql, [khMa]))?.total || 0);

const countLikedDichVu = (khMa) => countRows(
  `SELECT COUNT(*)::int AS total FROM thich_dvkdl t
   JOIN LATERAL (
     SELECT c.ttduyet_ma FROM chitiet_tt_duyet_dvkdl c
     WHERE c.dvkdl_ma = t.dvkdl_ma ORDER BY c.ct_tt_duyet_dvkdl_thoidiem DESC LIMIT 1
   ) s ON TRUE
   WHERE t.kh_ma = $1 AND s.ttduyet_ma = 'DA_DUYET'`, khMa
);

const countLikedDiemThamQuan = (khMa) => countRows(
  `SELECT COUNT(*)::int AS total FROM thich_dtq t
   JOIN LATERAL (
     SELECT c.ttduyet_ma FROM chitiet_ttd_dtq c
     WHERE c.dtq_ma = t.dtq_ma ORDER BY c.ctd_dtq_thoidiem DESC LIMIT 1
   ) s ON TRUE
   WHERE t.kh_ma = $1 AND s.ttduyet_ma = 'DA_DUYET'`, khMa
);

const countFollowedKhuDuLich = (khMa) => countRows(
  'SELECT COUNT(*)::int AS total FROM kh_theodoi_kdl t WHERE t.kh_ma = $1', khMa
);

module.exports = {
  findDichVu, findDiemThamQuan, findKhuDuLich, toggleDichVu, toggleDiemThamQuan, toggleKhuDuLich,
  syncDichVu, syncDiemThamQuan, syncKhuDuLich, listLikedDichVu, listLikedDiemThamQuan, listFollowedKhuDuLich,
  countLikedDichVu, countLikedDiemThamQuan, countFollowedKhuDuLich,
};
