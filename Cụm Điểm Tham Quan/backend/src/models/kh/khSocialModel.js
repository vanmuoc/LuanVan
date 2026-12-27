const db = require('../../config/db');

const rows = async (sql, params, client = db) => (await client.query(sql, params)).rows;
const one = async (sql, params, client = db) => (await rows(sql, params, client))[0] || null;

const DV_SELECT = `SELECT dv.dvkdl_ma, dv.dvkdl_ten, dv.dvkdl_luotxem, dv.dvkdl_luotthich, dv.dvkdl_luotmua,
       dm.dmdvkdl_ten, l.ldvkql_ten, kdl.kdl_ma, kdl.kdl_ten, kdl.kdl_danhgia, t.thoi_diem,
       (SELECT h.hadvkdl_link FROM hinhanhdvkdl h WHERE h.dvkdl_ma = dv.dvkdl_ma
        ORDER BY h.hadvkdl_thutu ASC LIMIT 1) AS anh_bia,
       (SELECT MIN(p.gia) + ROUND(MIN(p.gia) * COALESCE((SELECT pc.pcks_phantram FROM phichieckhausan pc WHERE pc.ndv_ma = dv.ndv_ma AND pc.pcks_thoidiem <= NOW() ORDER BY pc.pcks_thoidiem DESC LIMIT 1), 0) / 100.0, 0) FROM (
          SELECT DISTINCT ON (g.dtv_ma, g.kgpvkdl_ma) g.gdvkdl_gia AS gia FROM gia_dvkdl g
          WHERE g.dvkdl_ma = dv.dvkdl_ma ORDER BY g.dtv_ma, g.kgpvkdl_ma, g.gdvkdl_thoidiem DESC
        ) p) AS gia_thap_nhat
FROM thich_dvkdl t
JOIN dichvu_kdl dv ON dv.dvkdl_ma = t.dvkdl_ma
JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
LEFT JOIN loaidichvukdl l ON l.ldvkql_ma = dv.ldvkql_ma
JOIN LATERAL (
  SELECT c.ttduyet_ma FROM chitiet_tt_duyet_dvkdl c
  WHERE c.dvkdl_ma = dv.dvkdl_ma ORDER BY c.ct_tt_duyet_dvkdl_thoidiem DESC LIMIT 1
) s ON TRUE
WHERE t.kh_ma = $1 AND s.ttduyet_ma = 'DA_DUYET'
ORDER BY t.thoi_diem DESC`;

const DTQ_SELECT = `SELECT dtq.dtq_ma, dtq.dtq_ten, dtq.dtq_luotxem, dtq.dtq_luotthich, dtq.dtq_luotmua,
       dm.dmdtq_ten, l.ldtq_ten, kdl.kdl_ma, kdl.kdl_ten, kdl.kdl_danhgia, t.thoi_diem,
       (SELECT h.hadtq_link FROM hinhanhdtq h WHERE h.dtq_ma = dtq.dtq_ma
        ORDER BY h.hadtq_sothutu ASC LIMIT 1) AS anh_bia,
       (SELECT MIN(p.gia) + ROUND(MIN(p.gia) * COALESCE((SELECT pc.pcks_phantram FROM phichieckhausan pc WHERE pc.ndv_ma = dtq.ndv_ma AND pc.pcks_thoidiem <= NOW() ORDER BY pc.pcks_thoidiem DESC LIMIT 1), 0) / 100.0, 0) FROM (
          SELECT DISTINCT ON (g.dtv_ma, g.kgpvkdl_ma) g.gtq_gia AS gia FROM giathamquan g
          WHERE g.dtq_ma = dtq.dtq_ma ORDER BY g.dtv_ma, g.kgpvkdl_ma, g.gtq_thoidiem DESC
        ) p) AS gia_thap_nhat
FROM thich_dtq t
JOIN diem_tham_quan dtq ON dtq.dtq_ma = t.dtq_ma
JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
LEFT JOIN loaidiemthamquan l ON l.ldtq_ma = dtq.ldtq_ma
JOIN LATERAL (
  SELECT c.ttduyet_ma FROM chitiet_ttd_dtq c
  WHERE c.dtq_ma = dtq.dtq_ma ORDER BY c.ctd_dtq_thoidiem DESC LIMIT 1
) s ON TRUE
WHERE t.kh_ma = $1 AND s.ttduyet_ma = 'DA_DUYET'
ORDER BY t.thoi_diem DESC`;

const KDL_SELECT = `SELECT kdl.kdl_ma, kdl.kdl_ten, kdl.kdl_mota, kdl.kdl_danhgia, kdl.kdl_theodoi,
       dc.dc_gps, x.xa_ten, tinh.th_ten, t.kh_theodoi_kdl_thoidiem AS thoi_diem,
       (SELECT h.hsgtkdl_link FROM hinhanhgioithieukdl h WHERE h.kdl_ma = kdl.kdl_ma
        ORDER BY h.hsgtkdl_thutu ASC LIMIT 1) AS anh_bia
FROM kh_theodoi_kdl t
JOIN khudulich kdl ON kdl.kdl_ma = t.kdl_ma
JOIN dia_chi dc ON dc.dc_ma = kdl.dc_ma
JOIN xa x ON x.xa_ma = dc.xa_ma
JOIN tinh tinh ON tinh.th_ma = x.th_ma
WHERE t.kh_ma = $1
ORDER BY t.kh_theodoi_kdl_thoidiem DESC`;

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

const listLikedDichVu = (khMa) => rows(DV_SELECT, [khMa]);
const listLikedDiemThamQuan = (khMa) => rows(DTQ_SELECT, [khMa]);
const listFollowedKhuDuLich = (khMa) => rows(KDL_SELECT, [khMa]);

module.exports = {
  findDichVu, findDiemThamQuan, findKhuDuLich, toggleDichVu, toggleDiemThamQuan, toggleKhuDuLich,
  syncDichVu, syncDiemThamQuan, syncKhuDuLich, listLikedDichVu, listLikedDiemThamQuan, listFollowedKhuDuLich,
};
