const db = require('../../config/db');
const { commonWhere, pagedSql } = require('./publicExploreShared');

async function rows(sql, params, client = db) {
  const res = await client.query(sql, params);
  return res.rows;
}

async function one(sql, params, client = db) {
  const list = await rows(sql, params, client);
  return list[0] || null;
}

const DV_FROM = `FROM dichvu_kdl dv
JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
JOIN dia_chi dc ON dc.dc_ma = kdl.dc_ma
JOIN xa x ON x.xa_ma = dc.xa_ma
JOIN tinh t ON t.th_ma = x.th_ma
LEFT JOIN loaidichvukdl l ON l.ldvkql_ma = dv.ldvkql_ma
JOIN nganhdichvu n ON n.ndv_ma = dv.ndv_ma
LEFT JOIN LATERAL (
  SELECT p.pcks_phantram FROM phichieckhausan p
  WHERE p.ndv_ma = dv.ndv_ma AND p.pcks_thoidiem <= NOW() ORDER BY p.pcks_thoidiem DESC LIMIT 1
) pcks ON TRUE
JOIN LATERAL (
  SELECT c.ttduyet_ma FROM chitiet_tt_duyet_dvkdl c
  WHERE c.dvkdl_ma = dv.dvkdl_ma
  ORDER BY c.ct_tt_duyet_dvkdl_thoidiem DESC LIMIT 1
) s ON TRUE
LEFT JOIN LATERAL (
  SELECT MIN(pr.gia) + ROUND(MIN(pr.gia) * COALESCE(pcks.pcks_phantram, 0) / 100.0, 0) AS gia_thap_nhat FROM (
    SELECT DISTINCT ON (g.dtv_ma, g.kgpvkdl_ma) g.gdvkdl_gia AS gia
    FROM gia_dvkdl g WHERE g.dvkdl_ma = dv.dvkdl_ma
    ORDER BY g.dtv_ma, g.kgpvkdl_ma, g.gdvkdl_thoidiem DESC
  ) pr
) price ON TRUE`;

const DV_SELECT = `SELECT dv.dvkdl_ma, dv.dvkdl_ten, dv.dvkdl_mota, dv.dvkdl_sovetoidatrongngay,
       dv.dvkdl_luotxem, dv.dvkdl_luotthich, dv.dvkdl_luotmua,
       dv.dmdvkdl_ma, dm.dmdvkdl_ten, kdl.kdl_ma, kdl.kdl_ten, kdl.kdl_danhgia,
       dv.ldvkql_ma, l.ldvkql_ten, dv.ndv_ma, n.ndv_ten,
       t.th_ma, t.th_ten, x.xa_ma, x.xa_ten, dc.dc_gps,
       s.ttduyet_ma, price.gia_thap_nhat,
       (SELECT h.hadvkdl_link FROM hinhanhdvkdl h WHERE h.dvkdl_ma = dv.dvkdl_ma
        ORDER BY h.hadvkdl_thutu ASC LIMIT 1) AS anh_bia
${DV_FROM}`;

const DV_SORTS = {
  pho_bien: 'dv.dvkdl_luotmua DESC NULLS LAST, dv.dvkdl_ma DESC',
  danh_gia: 'kdl.kdl_danhgia DESC NULLS LAST, dv.dvkdl_ma DESC',
  gia_tang: 'price.gia_thap_nhat ASC NULLS LAST, dv.dvkdl_ma DESC',
  gia_giam: 'price.gia_thap_nhat DESC NULLS LAST, dv.dvkdl_ma DESC',
  yeu_thich: 'dv.dvkdl_luotthich DESC NULLS LAST, dv.dvkdl_ma DESC',
};

function dvWhere(f, params) {
  const parts = commonWhere(f, params, { statusPrefix: 's.', searchCol: 'dv.dvkdl_ten', productAlias: 'dv' });
  if (f.dmdvkdl_ma) {
    params.push(f.dmdvkdl_ma);
    parts.push(`dv.dmdvkdl_ma = $${params.length}`);
  }
  if (f.loai_ma) {
    params.push(f.loai_ma);
    parts.push(`dv.ldvkql_ma = $${params.length}`);
  }
  if (f.kdv_ma) {
    params.push(f.kdv_ma);
    parts.push(`EXISTS (SELECT 1 FROM kdv_dichvu kd WHERE kd.dvkdl_ma = dv.dvkdl_ma AND kd.kdv_ma = $${params.length})`);
  }
  if (f.kgpvkdl_ma) {
    params.push(f.kgpvkdl_ma);
    if (/^\d{2}:\d{2}-\d{2}:\d{2}$/.test(String(f.kgpvkdl_ma))) {
      parts.push(`EXISTS (SELECT 1 FROM khunggiophucvu k WHERE k.dvkdl_ma = dv.dvkdl_ma AND k.kgpvkdl_trangthai = TRUE AND to_char(k.kgpvkdl_batdau, 'HH24:MI') || '-' || to_char(k.kgpvkdl_ketthuc, 'HH24:MI') = $${params.length})`);
    } else {
      parts.push(`EXISTS (SELECT 1 FROM khunggiophucvu k WHERE k.dvkdl_ma = dv.dvkdl_ma AND k.kgpvkdl_trangthai = TRUE AND k.kgpvkdl_ma = $${params.length})`);
    }
  }
  if (f.ngay) {
    params.push(f.ngay);
    const p = `$${params.length}::date`;
    parts.push(`(
      EXISTS (SELECT 1 FROM dvkdl_tonngay ton WHERE ton.dvkdl_ma = dv.dvkdl_ma AND ton.dvkdlton_ngay = ${p} AND ton.dvkdlton_soluongton > 0)
      OR (${p} >= (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND dv.dvkdl_sovetoidatrongngay > 0 AND EXISTS (
        SELECT 1 FROM khunggiophucvu k
        JOIN gia_dvkdl g ON g.dvkdl_ma = k.dvkdl_ma AND g.kgpvkdl_ma = k.kgpvkdl_ma
        WHERE k.dvkdl_ma = dv.dvkdl_ma AND k.kgpvkdl_trangthai = TRUE
          AND (${p} > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date OR k.kgpvkdl_ketthuc > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::time)
          AND NOT EXISTS (SELECT 1 FROM dvkdl_tonngay t0 WHERE t0.dvkdl_ma = dv.dvkdl_ma AND t0.dtv_ma = g.dtv_ma AND t0.kgpvkdl_ma = k.kgpvkdl_ma AND t0.dvkdlton_ngay = ${p})
      ))
    )`);
  }
  return `WHERE ${parts.join(' AND ')}`;
}

async function listDichVu(f = {}, limit = 20, offset = 0) {
  const params = [];
  const where = dvWhere(f, params);
  const sort = DV_SORTS[f.sort] || DV_SORTS.pho_bien;
  return rows(pagedSql(DV_SELECT, where, sort, params, limit, offset), params);
}

async function countDichVu(f = {}) {
  const params = [];
  const where = dvWhere(f, params);
  const row = await one(`SELECT COUNT(*)::int AS total ${DV_FROM} ${where}`, params);
  return row ? row.total : 0;
}

module.exports = { listDichVu, countDichVu };
