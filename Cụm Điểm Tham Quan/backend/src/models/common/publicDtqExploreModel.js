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

const DTQ_FROM = `FROM diem_tham_quan dtq
JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
JOIN dia_chi dc ON dc.dc_ma = kdl.dc_ma
JOIN xa x ON x.xa_ma = dc.xa_ma
JOIN tinh t ON t.th_ma = x.th_ma
JOIN khudichvu kdv ON kdv.kdv_ma = dtq.kdv_ma
LEFT JOIN loaidiemthamquan l ON l.ldtq_ma = dtq.ldtq_ma
JOIN nganhdichvu n ON n.ndv_ma = dtq.ndv_ma
LEFT JOIN LATERAL (
  SELECT p.pcks_phantram FROM phichieckhausan p
  WHERE p.ndv_ma = dtq.ndv_ma AND p.pcks_thoidiem <= NOW() ORDER BY p.pcks_thoidiem DESC LIMIT 1
) pcks ON TRUE
JOIN LATERAL (
  SELECT c.ttduyet_ma FROM chitiet_ttd_dtq c
  WHERE c.dtq_ma = dtq.dtq_ma
  ORDER BY c.ctd_dtq_thoidiem DESC LIMIT 1
) s ON TRUE
LEFT JOIN LATERAL (
  SELECT MIN(pr.gia) + ROUND(MIN(pr.gia) * COALESCE(pcks.pcks_phantram, 0) / 100.0, 0) AS gia_thap_nhat FROM (
    SELECT DISTINCT ON (g.dtv_ma, g.kgpvkdl_ma) g.gtq_gia AS gia
    FROM giathamquan g WHERE g.dtq_ma = dtq.dtq_ma
    ORDER BY g.dtv_ma, g.kgpvkdl_ma, g.gtq_thoidiem DESC
  ) pr
) price ON TRUE`;

const DTQ_SELECT = `SELECT dtq.dtq_ma, dtq.dtq_ten, dtq.dtq_mota, dtq.dtq_sovetoidatrongngay,
       dtq.dtq_luotxem, dtq.dtq_luotthich, dtq.dtq_luotmua,
       dtq.dmdtq_ma, dm.dmdtq_ten, kdl.kdl_ma, kdl.kdl_ten, kdl.kdl_danhgia,
       dtq.kdv_ma, kdv.kdv_ten, dtq.ldtq_ma, l.ldtq_ten, dtq.ndv_ma, n.ndv_ten,
       t.th_ma, t.th_ten, x.xa_ma, x.xa_ten, dc.dc_gps,
       s.ttduyet_ma, price.gia_thap_nhat,
       (SELECT h.hadtq_link FROM hinhanhdtq h WHERE h.dtq_ma = dtq.dtq_ma
        ORDER BY h.hadtq_sothutu ASC LIMIT 1) AS anh_bia
${DTQ_FROM}`;

const DTQ_SORTS = {
  pho_bien: 'dtq.dtq_luotmua DESC NULLS LAST, dtq.dtq_ma DESC',
  danh_gia: 'kdl.kdl_danhgia DESC NULLS LAST, dtq.dtq_ma DESC',
  gia_tang: 'price.gia_thap_nhat ASC NULLS LAST, dtq.dtq_ma DESC',
  gia_giam: 'price.gia_thap_nhat DESC NULLS LAST, dtq.dtq_ma DESC',
  yeu_thich: 'dtq.dtq_luotthich DESC NULLS LAST, dtq.dtq_ma DESC',
};

function dtqWhere(f, params) {
  const parts = commonWhere(f, params, { statusPrefix: 's.', searchCol: 'dtq.dtq_ten', productAlias: 'dtq' });
  if (f.kdv_ma) {
    params.push(f.kdv_ma);
    parts.push(`dtq.kdv_ma = $${params.length}`);
  }
  if (f.dmdtq_ma) {
    params.push(f.dmdtq_ma);
    parts.push(`dtq.dmdtq_ma = $${params.length}`);
  }
  if (f.loai_ma) {
    params.push(f.loai_ma);
    parts.push(`dtq.ldtq_ma = $${params.length}`);
  }
  if (f.kgpvkdl_ma) {
    params.push(f.kgpvkdl_ma);
    if (/^\d{2}:\d{2}-\d{2}:\d{2}$/.test(String(f.kgpvkdl_ma))) {
      parts.push(`EXISTS (SELECT 1 FROM khunggiophucvu k WHERE k.dtq_ma = dtq.dtq_ma AND k.kgpvkdl_trangthai = TRUE AND to_char(k.kgpvkdl_batdau, 'HH24:MI') || '-' || to_char(k.kgpvkdl_ketthuc, 'HH24:MI') = $${params.length})`);
    } else {
      parts.push(`EXISTS (SELECT 1 FROM khunggiophucvu k WHERE k.dtq_ma = dtq.dtq_ma AND k.kgpvkdl_trangthai = TRUE AND k.kgpvkdl_ma = $${params.length})`);
    }
  }
  if (f.ngay) {
    params.push(f.ngay);
    const p = `$${params.length}::date`;
    parts.push(`(
      EXISTS (SELECT 1 FROM dtq_tonngay ton WHERE ton.dtq_ma = dtq.dtq_ma AND ton.dtqton_ngay = ${p} AND ton.dtqton_soluongton > 0)
      OR (${p} >= (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND dtq.dtq_sovetoidatrongngay > 0 AND EXISTS (
        SELECT 1 FROM khunggiophucvu k
        JOIN giathamquan g ON g.dtq_ma = k.dtq_ma AND g.kgpvkdl_ma = k.kgpvkdl_ma
        WHERE k.dtq_ma = dtq.dtq_ma AND k.kgpvkdl_trangthai = TRUE
          AND (${p} > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date OR k.kgpvkdl_ketthuc > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::time)
          AND NOT EXISTS (SELECT 1 FROM dtq_tonngay t0 WHERE t0.dtq_ma = dtq.dtq_ma AND t0.dtv_ma = g.dtv_ma AND t0.kgpvkdl_ma = k.kgpvkdl_ma AND t0.dtqton_ngay = ${p})
      ))
    )`);
  }
  return `WHERE ${parts.join(' AND ')}`;
}

async function listDiemThamQuan(f = {}, limit = 20, offset = 0) {
  const params = [];
  const where = dtqWhere(f, params);
  const sort = DTQ_SORTS[f.sort] || DTQ_SORTS.pho_bien;
  return rows(pagedSql(DTQ_SELECT, where, sort, params, limit, offset), params);
}

async function countDiemThamQuan(f = {}) {
  const params = [];
  const where = dtqWhere(f, params);
  const row = await one(`SELECT COUNT(*)::int AS total ${DTQ_FROM} ${where}`, params);
  return row ? row.total : 0;
}

async function listNganhWithDescendants(ma) {
  return rows(
    `WITH RECURSIVE con AS (
       SELECT ndv_ma FROM nganhdichvu WHERE ndv_ma = $1
       UNION ALL
       SELECT c.ndv_ma FROM nganhdichvu c JOIN con p ON c.ndv_ma_cha = p.ndv_ma
     )
     SELECT ndv_ma FROM con`,
    [ma]
  );
}

module.exports = { listDiemThamQuan, countDiemThamQuan, listNganhWithDescendants };
