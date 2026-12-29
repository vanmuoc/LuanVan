const db = require('../../config/db');

const q = (sql, params) => db.query(sql, params);

const KDL_FILTER = `
  WHERE ($1::text IS NULL OR k.kdl_ten ILIKE '%' || $1 || '%' OR k.kdl_email ILIKE '%' || $1 || '%')
    AND ($2::text IS NULL OR t.th_ma = $2)
    AND ($3::text IS NULL OR x.xa_ma = $3)
    AND ($4::numeric IS NULL OR k.kdl_danhgia >= $4::numeric)`;

const KDL_SELECT = `
  SELECT k.kdl_ma, k.kdl_ten, k.kdl_email, k.kdl_danhgia, k.kdl_theodoi,
         dc.dc_mota, dc.dc_gps, x.xa_ten, t.th_ten,
         (SELECT COUNT(DISTINCT s.hd_kdl_ma)::int FROM hoadonkdltheokdl s WHERE s.kdl_ma = k.kdl_ma) AS so_don,
         (SELECT COUNT(*)::int FROM yeucauxulysuco_dtq y WHERE y.kdl_ma = k.kdl_ma) AS so_su_co
  FROM khudulich k
  JOIN dia_chi dc ON dc.dc_ma = k.dc_ma
  JOIN xa x ON x.xa_ma = dc.xa_ma
  JOIN tinh t ON t.th_ma = x.th_ma`;

async function listKdl(params, limit, offset) {
  const { rows } = await q(
    `${KDL_SELECT} ${KDL_FILTER} ORDER BY k.kdl_ten ASC LIMIT $5 OFFSET $6`,
    [params.q, params.th_ma, params.xa_ma, params.danh_gia, limit, offset]
  );
  return rows;
}

async function countKdl(params) {
  const { rows } = await q(
    `SELECT COUNT(*)::int AS total FROM khudulich k
     JOIN dia_chi dc ON dc.dc_ma = k.dc_ma
     JOIN xa x ON x.xa_ma = dc.xa_ma
     JOIN tinh t ON t.th_ma = x.th_ma ${KDL_FILTER}`,
    [params.q, params.th_ma, params.xa_ma, params.danh_gia]
  );
  return rows[0]?.total || 0;
}

const KH_FILTER = `
  WHERE ($1::text IS NULL OR kh.kh_ten ILIKE '%' || $1 || '%'
    OR kh.kh_sdt ILIKE '%' || $1 || '%' OR kh.kh_email ILIKE '%' || $1 || '%')`;

async function listKh(params, limit, offset) {
  const { rows } = await q(
    `SELECT kh.kh_ma, kh.kh_ten, kh.kh_sdt, kh.kh_email, kh.kh_gioitinh, kh.kh_ngaysinh,
            (SELECT COUNT(*)::int FROM hoadonkhudulich h WHERE h.kh_ma = kh.kh_ma) AS so_don,
            (SELECT COUNT(*)::int FROM yeucauxulysuco_dtq y
              JOIN hoadonkhudulich h2 ON h2.hd_kdl_ma = y.hd_kdl_ma WHERE h2.kh_ma = kh.kh_ma) AS so_su_co
     FROM khachhang kh ${KH_FILTER} ORDER BY kh.kh_ten ASC LIMIT $2 OFFSET $3`,
    [params.q, limit, offset]
  );
  return rows;
}

async function countKh(params) {
  const { rows } = await q(
    `SELECT COUNT(*)::int AS total FROM khachhang kh ${KH_FILTER}`,
    [params.q]
  );
  return rows[0]?.total || 0;
}

module.exports = { listKdl, countKdl, listKh, countKh };
