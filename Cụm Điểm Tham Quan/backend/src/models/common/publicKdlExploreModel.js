const db = require('../../config/db');

async function rows(sql, params, client = db) {
  const res = await client.query(sql, params);
  return res.rows;
}

async function one(sql, params, client = db) {
  const list = await rows(sql, params, client);
  return list[0] || null;
}

const KDL_FROM = `FROM khudulich kdl
JOIN dia_chi dc ON dc.dc_ma = kdl.dc_ma
JOIN xa x ON x.xa_ma = dc.xa_ma
JOIN tinh t ON t.th_ma = x.th_ma`;

const KDL_SELECT = `SELECT kdl.kdl_ma, kdl.kdl_ten, kdl.kdl_mota, kdl.kdl_hinhanh,
       kdl.kdl_danhgia, kdl.kdl_theodoi,
       dc.dc_mota, dc.dc_gps, x.xa_ma, x.xa_ten, t.th_ma, t.th_ten,
       (SELECT h.hsgtkdl_link FROM hinhanhgioithieukdl h
        WHERE h.kdl_ma = kdl.kdl_ma ORDER BY h.hsgtkdl_thutu ASC LIMIT 1) AS anh_bia
${KDL_FROM}`;

const KDL_SORTS = {
  danh_gia: 'kdl.kdl_danhgia DESC NULLS LAST, kdl.kdl_ma DESC',
  theo_doi: 'kdl.kdl_theodoi DESC NULLS LAST, kdl.kdl_ma DESC',
  moi_nhat: 'kdl.kdl_ma DESC',
};

function kdlWhere(filters, params) {
  const parts = [];
  if (filters.q) {
    params.push(`%${filters.q}%`);
    parts.push(`kdl.kdl_ten ILIKE $${params.length}`);
  }
  if (filters.th_ma) {
    params.push(filters.th_ma);
    parts.push(`t.th_ma = $${params.length}`);
  }
  if (filters.xa_ma) {
    params.push(filters.xa_ma);
    parts.push(`x.xa_ma = $${params.length}`);
  }
  return parts.length ? `WHERE ${parts.join(' AND ')}` : '';
}

async function listKdl(filters = {}, limit = 20, offset = 0) {
  const params = [];
  const where = kdlWhere(filters, params);
  const sort = KDL_SORTS[filters.sort] || KDL_SORTS.danh_gia;
  params.push(limit, offset);
  const sql = `${KDL_SELECT} ${where} ORDER BY ${sort} LIMIT $${params.length - 1} OFFSET $${params.length}`;
  return rows(sql, params);
}

async function countKdl(filters = {}) {
  const params = [];
  const where = kdlWhere(filters, params);
  const row = await one(`SELECT COUNT(*)::int AS total ${KDL_FROM} ${where}`, params);
  return row ? row.total : 0;
}

async function findKdl(ma) {
  return one(
    `SELECT kdl.kdl_ma, kdl.kdl_ten, kdl.kdl_mota, kdl.kdl_hinhanh,
            kdl.kdl_danhgia, kdl.kdl_theodoi,
            dc.dc_mota, dc.dc_gps, x.xa_ma, x.xa_ten, t.th_ma, t.th_ten,
            (SELECT h.hsgtkdl_link FROM hinhanhgioithieukdl h
             WHERE h.kdl_ma = kdl.kdl_ma ORDER BY h.hsgtkdl_thutu ASC LIMIT 1) AS anh_bia,
            (SELECT COALESCE(json_agg(json_build_object(
               'ma', h.hsgtkdl_ma, 'ten', h.hsgtkdl_ten, 'link', h.hsgtkdl_link, 'thutu', h.hsgtkdl_thutu
             ) ORDER BY h.hsgtkdl_thutu), '[]'::json)
             FROM hinhanhgioithieukdl h WHERE h.kdl_ma = kdl.kdl_ma) AS hinh_anh
     ${KDL_FROM}
     WHERE kdl.kdl_ma = $1 LIMIT 1`,
    [ma]
  );
}

async function mapPins() {
  return rows(
    `SELECT kdl.kdl_ma, kdl.kdl_ten, kdl.kdl_danhgia, dc.dc_gps, x.xa_ten, t.th_ten
     ${KDL_FROM}
     WHERE dc.dc_gps IS NOT NULL AND btrim(dc.dc_gps) <> ''
     ORDER BY kdl.kdl_danhgia DESC NULLS LAST
     LIMIT 200`
  );
}

const listKhudichvu = (kdlMa) =>
  rows('SELECT kdv_ma, kdv_ten, kdv_mota FROM khudichvu WHERE kdl_ma = $1 ORDER BY kdv_ten ASC', [kdlMa]);

const listDanhMucDv = (kdlMa) =>
  rows('SELECT dmdvkdl_ma, dmdvkdl_ten FROM danhmucdv_kdl WHERE kdl_ma = $1 ORDER BY dmdvkdl_ten ASC', [kdlMa]);

const listDanhMucDtq = (kdlMa) =>
  rows('SELECT dmdtq_ma, dmdtq_ten FROM danhmucdiemthamquan WHERE kdl_ma = $1 ORDER BY dmdtq_ten ASC', [kdlMa]);

const listKhungGio = (kdlMa) =>
  rows(
    `SELECT kgpvkdl_ma, kgpvkdl_ten, kgpvkdl_batdau, kgpvkdl_ketthuc
     FROM khunggiophucvu WHERE kdl_ma = $1 AND kgpvkdl_trangthai = TRUE
     ORDER BY kgpvkdl_batdau ASC`,
    [kdlMa]
  );

module.exports = {
  listKdl,
  countKdl,
  findKdl,
  mapPins,
  listKhudichvu,
  listDanhMucDv,
  listDanhMucDtq,
  listKhungGio,
};
