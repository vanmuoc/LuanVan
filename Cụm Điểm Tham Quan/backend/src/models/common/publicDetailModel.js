const db = require('../../config/db');

const rows = async (sql, params, client = db) => (await client.query(sql, params)).rows;
const one = async (sql, params, client = db) => (await rows(sql, params, client))[0] || null;
const run = async (sql, params, client = db) => (await client.query(sql, params)).rowCount;

const CURRENT_POLICY = `LEFT JOIN LATERAL (
  SELECT json_build_object(
    'ten', p.pphd_kdl_ten,
    'mo_ta', p.pphd_kdl_mota,
    'phan_tram', p.pphd_kdl_phantram,
    'thoi_gian_doi', p.pphd_kdl_thoigiandoi,
    'ap_dung_tu', p.pphd_kdl_thoigian
  ) AS chinh_sach_huy
  FROM phuphihuydonkdl p
  WHERE p.kdl_ma = kdl.kdl_ma AND p.pphd_kdl_thoigian <= NOW()
  ORDER BY p.pphd_kdl_thoigian DESC, p.pphd_kdl_ma DESC
  LIMIT 1
) pphd ON TRUE`;

const KDL_DETAIL = `SELECT kdl.kdl_ma, kdl.kdl_ten, kdl.kdl_mota, kdl.kdl_hinhanh, kdl.kdl_danhgia, kdl.kdl_theodoi,
       dc.dc_mota, dc.dc_gps, x.xa_ten, t.th_ten,
       (SELECT COALESCE(json_agg(json_build_object('ma', h.hsgtkdl_ma, 'ten', h.hsgtkdl_ten, 'link', h.hsgtkdl_link, 'thutu', h.hsgtkdl_thutu) ORDER BY h.hsgtkdl_thutu), '[]'::json)
          FROM hinhanhgioithieukdl h WHERE h.kdl_ma = kdl.kdl_ma) AS hinh_anh,
       (SELECT COALESCE(json_agg(json_build_object('ma', v.vgtkdl_ma, 'ten', v.vgtkdl_ten, 'link', v.vgtkdl_link, 'thutu', v.vgtkdl_thutu) ORDER BY v.vgtkdl_thutu), '[]'::json)
          FROM videogioithieukdl v WHERE v.kdl_ma = kdl.kdl_ma) AS video,
       pphd.chinh_sach_huy
FROM khudulich kdl
JOIN dia_chi dc ON dc.dc_ma = kdl.dc_ma
JOIN xa x ON x.xa_ma = dc.xa_ma
JOIN tinh t ON t.th_ma = x.th_ma
${CURRENT_POLICY}`;

const DV_DETAIL = `SELECT dv.dvkdl_ma, dv.dvkdl_ten, dv.dvkdl_mota, dv.dvkdl_sovetoidatrongngay,
       dv.dvkdl_luotxem, dv.dvkdl_luotthich, dv.dvkdl_luotmua,
       dv.dmdvkdl_ma, dm.dmdvkdl_ten, dm.kdl_ma, kdl.kdl_ten,
       dv.ldvkql_ma, l.ldvkql_ten, dv.ndv_ma, n.ndv_ten, pcks.pcks_phantram,
       t.ttduyet_ma, s.ttduyet_ten, t.noidung,
       (SELECT COALESCE(json_agg(json_build_object('ma', h.hadvkdl_ma, 'link', h.hadvkdl_link, 'mota', h.hadvkdl_mota, 'thutu', h.hadvkdl_thutu) ORDER BY h.hadvkdl_thutu), '[]'::json)
          FROM hinhanhdvkdl h WHERE h.dvkdl_ma = dv.dvkdl_ma) AS hinh_anh,
       (SELECT COALESCE(json_agg(json_build_object('ma', v.vdvkdl_ma, 'ten', v.vdvkdl_ten, 'link', v.vdvkdl_link, 'thutu', v.vdvkdl_thuthu) ORDER BY v.vdvkdl_thuthu), '[]'::json)
          FROM videodvkdl v WHERE v.dvkdl_ma = dv.dvkdl_ma) AS video,
       (SELECT COALESCE(json_agg(json_build_object('ma', k.kgpvkdl_ma, 'ten', k.kgpvkdl_ten, 'batdau', k.kgpvkdl_batdau, 'ketthuc', k.kgpvkdl_ketthuc) ORDER BY k.kgpvkdl_batdau), '[]'::json)
          FROM khunggio_dvkdl g JOIN khunggiophucvu k ON k.kgpvkdl_ma = g.kgpvkdl_ma
          WHERE g.dvkdl_ma = dv.dvkdl_ma AND k.kgpvkdl_trangthai = TRUE) AS khung_gio,
       (SELECT COALESCE(json_agg(json_build_object('dtv_ma', x.dtv_ma, 'dtv_ten', x.dtv_ten, 'kgpvkdl_ma', x.kgpvkdl_ma, 'kgpvkdl_ten', x.kgpvkdl_ten, 'gia', x.gia, 'thoidiem', x.thoidiem) ORDER BY x.dtv_ma), '[]'::json)
          FROM (SELECT DISTINCT ON (g.dtv_ma, g.kgpvkdl_ma) g.dtv_ma, d.dtv_ten, g.kgpvkdl_ma, k.kgpvkdl_ten, g.gdvkdl_gia AS gia, g.gdvkdl_thoidiem AS thoidiem
                FROM gia_dvkdl g JOIN doi_tuong_ve d ON d.dtv_ma = g.dtv_ma JOIN khunggiophucvu k ON k.kgpvkdl_ma = g.kgpvkdl_ma
                WHERE g.dvkdl_ma = dv.dvkdl_ma ORDER BY g.dtv_ma, g.kgpvkdl_ma, g.gdvkdl_thoidiem DESC) x) AS bang_gia,
       (SELECT COALESCE(json_agg(json_build_object('dtv_ma', tn.dtv_ma, 'kgpvkdl_ma', tn.kgpvkdl_ma, 'ngay', tn.ngay, 'soluongton', tn.soluongton, 'sovetoida', tn.sovetoida) ORDER BY tn.ngay), '[]'::json)
          FROM (
            SELECT t1.dtv_ma, t1.kgpvkdl_ma, t1.dvkdlton_ngay AS ngay, t1.dvkdlton_soluongton AS soluongton, t1.dvkdlton_sovetoidatrongngay AS sovetoida
            FROM dvkdl_tonngay t1 WHERE t1.dvkdl_ma = dv.dvkdl_ma AND t1.dvkdlton_ngay BETWEEN (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + 13
            UNION ALL
            SELECT pr.dtv_ma, kg.kgpvkdl_ma, gs::date AS ngay, dv.dvkdl_sovetoidatrongngay AS soluongton, dv.dvkdl_sovetoidatrongngay AS sovetoida
            FROM khunggio_dvkdl kg JOIN khunggiophucvu k ON k.kgpvkdl_ma = kg.kgpvkdl_ma
            JOIN (SELECT DISTINCT g.dtv_ma, g.kgpvkdl_ma FROM gia_dvkdl g WHERE g.dvkdl_ma = dv.dvkdl_ma) pr ON pr.kgpvkdl_ma = kg.kgpvkdl_ma
            CROSS JOIN generate_series((NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + 13, INTERVAL '1 day') AS gs
            WHERE kg.dvkdl_ma = dv.dvkdl_ma AND k.kgpvkdl_trangthai = TRUE
              AND (gs::date > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date OR k.kgpvkdl_ketthuc > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::time)
              AND NOT EXISTS (SELECT 1 FROM dvkdl_tonngay t2 WHERE t2.dvkdl_ma = dv.dvkdl_ma AND t2.dtv_ma = pr.dtv_ma AND t2.kgpvkdl_ma = kg.kgpvkdl_ma AND t2.dvkdlton_ngay = gs::date)
          ) tn) AS ton_ngay,
       pphd.chinh_sach_huy
FROM dichvu_kdl dv
JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
LEFT JOIN loaidichvukdl l ON l.ldvkql_ma = dv.ldvkql_ma
JOIN nganhdichvu n ON n.ndv_ma = dv.ndv_ma
LEFT JOIN LATERAL (
  SELECT p.pcks_phantram FROM phichieckhausan p WHERE p.ndv_ma = dv.ndv_ma AND p.pcks_thoidiem <= NOW() ORDER BY p.pcks_thoidiem DESC LIMIT 1
) pcks ON TRUE
LEFT JOIN LATERAL (
  SELECT c.ttduyet_ma, c.ct_tt_duyet_dvkdl_noidung AS noidung
  FROM chitiet_tt_duyet_dvkdl c WHERE c.dvkdl_ma = dv.dvkdl_ma
  ORDER BY c.ct_tt_duyet_dvkdl_thoidiem DESC LIMIT 1
) t ON TRUE
LEFT JOIN trangthaiduyet s ON s.ttduyet_ma = t.ttduyet_ma
${CURRENT_POLICY}`;

const DTQ_DETAIL = `SELECT dtq.dtq_ma, dtq.dtq_ten, dtq.dtq_mota, dtq.dtq_sovetoidatrongngay,
       dtq.dtq_luotxem, dtq.dtq_luotthich, dtq.dtq_luotmua,
       dtq.dmdtq_ma, dm.dmdtq_ten, dm.kdl_ma, kdl.kdl_ten,
       dtq.kdv_ma, kdv.kdv_ten, dtq.ldtq_ma, l.ldtq_ten, dtq.ndv_ma, n.ndv_ten, pcks.pcks_phantram,
       t.ttduyet_ma, s.ttduyet_ten, t.noidung,
       (SELECT COALESCE(json_agg(json_build_object('ma', h.hadtq_ma, 'link', h.hadtq_link, 'mota', h.hadtq_mota, 'thutu', h.hadtq_sothutu) ORDER BY h.hadtq_sothutu), '[]'::json)
          FROM hinhanhdtq h WHERE h.dtq_ma = dtq.dtq_ma) AS hinh_anh,
       (SELECT COALESCE(json_agg(json_build_object('ma', v.vdtq_ma, 'ten', v.vdtq_ten, 'link', v.vdtq_link, 'thutu', v.vdtq_thutu) ORDER BY v.vdtq_thutu), '[]'::json)
          FROM videodtq v WHERE v.dtq_ma = dtq.dtq_ma) AS video,
       (SELECT COALESCE(json_agg(json_build_object('ma', k.kgpvkdl_ma, 'ten', k.kgpvkdl_ten, 'batdau', k.kgpvkdl_batdau, 'ketthuc', k.kgpvkdl_ketthuc) ORDER BY k.kgpvkdl_batdau), '[]'::json)
          FROM khunggio_dtq g JOIN khunggiophucvu k ON k.kgpvkdl_ma = g.kgpvkdl_ma
          WHERE g.dtq_ma = dtq.dtq_ma AND k.kgpvkdl_trangthai = TRUE) AS khung_gio,
       (SELECT COALESCE(json_agg(json_build_object('dtv_ma', x.dtv_ma, 'dtv_ten', x.dtv_ten, 'kgpvkdl_ma', x.kgpvkdl_ma, 'kgpvkdl_ten', x.kgpvkdl_ten, 'gia', x.gia, 'thoidiem', x.thoidiem) ORDER BY x.dtv_ma), '[]'::json)
          FROM (SELECT DISTINCT ON (g.dtv_ma, g.kgpvkdl_ma) g.dtv_ma, d.dtv_ten, g.kgpvkdl_ma, k.kgpvkdl_ten, g.gtq_gia AS gia, g.gtq_thoidiem AS thoidiem
                FROM giathamquan g JOIN doi_tuong_ve d ON d.dtv_ma = g.dtv_ma JOIN khunggiophucvu k ON k.kgpvkdl_ma = g.kgpvkdl_ma
                WHERE g.dtq_ma = dtq.dtq_ma ORDER BY g.dtv_ma, g.kgpvkdl_ma, g.gtq_thoidiem DESC) x) AS bang_gia,
       (SELECT COALESCE(json_agg(json_build_object('dtv_ma', tn.dtv_ma, 'kgpvkdl_ma', tn.kgpvkdl_ma, 'ngay', tn.ngay, 'soluongton', tn.soluongton, 'sovetoida', tn.sovetoida) ORDER BY tn.ngay), '[]'::json)
          FROM (
            SELECT t1.dtv_ma, t1.kgpvkdl_ma, t1.dtqton_ngay AS ngay, t1.dtqton_soluongton AS soluongton, t1.dtqton_sovetoida AS sovetoida
            FROM dtq_tonngay t1 WHERE t1.dtq_ma = dtq.dtq_ma AND t1.dtqton_ngay BETWEEN (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + 13
            UNION ALL
            SELECT pr.dtv_ma, kg.kgpvkdl_ma, gs::date AS ngay, dtq.dtq_sovetoidatrongngay AS soluongton, dtq.dtq_sovetoidatrongngay AS sovetoida
            FROM khunggio_dtq kg JOIN khunggiophucvu k ON k.kgpvkdl_ma = kg.kgpvkdl_ma
            JOIN (SELECT DISTINCT g.dtv_ma, g.kgpvkdl_ma FROM giathamquan g WHERE g.dtq_ma = dtq.dtq_ma) pr ON pr.kgpvkdl_ma = kg.kgpvkdl_ma
            CROSS JOIN generate_series((NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + 13, INTERVAL '1 day') AS gs
            WHERE kg.dtq_ma = dtq.dtq_ma AND k.kgpvkdl_trangthai = TRUE
              AND (gs::date > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date OR k.kgpvkdl_ketthuc > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::time)
              AND NOT EXISTS (SELECT 1 FROM dtq_tonngay t2 WHERE t2.dtq_ma = dtq.dtq_ma AND t2.dtv_ma = pr.dtv_ma AND t2.kgpvkdl_ma = kg.kgpvkdl_ma AND t2.dtqton_ngay = gs::date)
          ) tn) AS ton_ngay,
       pphd.chinh_sach_huy
FROM diem_tham_quan dtq
JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
JOIN khudichvu kdv ON kdv.kdv_ma = dtq.kdv_ma
JOIN loaidiemthamquan l ON l.ldtq_ma = dtq.ldtq_ma
JOIN nganhdichvu n ON n.ndv_ma = dtq.ndv_ma
LEFT JOIN LATERAL (
  SELECT p.pcks_phantram FROM phichieckhausan p WHERE p.ndv_ma = dtq.ndv_ma AND p.pcks_thoidiem <= NOW() ORDER BY p.pcks_thoidiem DESC LIMIT 1
) pcks ON TRUE
LEFT JOIN LATERAL (
  SELECT c.ttduyet_ma, c.ctd_dtq_noidung AS noidung
  FROM chitiet_ttd_dtq c WHERE c.dtq_ma = dtq.dtq_ma
  ORDER BY c.ctd_dtq_thoidiem DESC LIMIT 1
) t ON TRUE
LEFT JOIN trangthaiduyet s ON s.ttduyet_ma = t.ttduyet_ma
${CURRENT_POLICY}`;

const findKhuDuLich = (ma, client = db) => one(`${KDL_DETAIL} WHERE kdl.kdl_ma = $1 LIMIT 1`, [ma], client);
const findDichVu = (ma, client = db) => one(`${DV_DETAIL} WHERE dv.dvkdl_ma = $1 LIMIT 1`, [ma], client);
const findDiemThamQuan = (ma, client = db) => one(`${DTQ_DETAIL} WHERE dtq.dtq_ma = $1 LIMIT 1`, [ma], client);

const incrementDichVuView = (ma, client = db) =>
  run(`UPDATE dichvu_kdl SET dvkdl_luotxem = COALESCE(dvkdl_luotxem, 0) + 1 WHERE dvkdl_ma = $1`, [ma], client);
const incrementDiemThamQuanView = (ma, client = db) =>
  run(`UPDATE diem_tham_quan SET dtq_luotxem = COALESCE(dtq_luotxem, 0) + 1 WHERE dtq_ma = $1`, [ma], client);

module.exports = { findKhuDuLich, findDichVu, findDiemThamQuan, incrementDichVuView, incrementDiemThamQuanView };
