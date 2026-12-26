const db = require('../../config/db');

const q = (sql, params, client = db) => client.query(sql, params);

const LIST_SELECT = `
  SELECT y.ycxlsc_kdl_ma, y.ycxlsc_kdl_ten, y.ycxlsc_kdl_mota, y.ycxlsc_kdl_thoidiemlap,
         y.ycxlsc_kdl_trangthaixuly, y.ycxlsc_kdl_thoidiemxuly, y.hd_kdl_ma, y.kdl_ma,
         k.kdl_ten, kh.kh_ten, kh.kh_sdt, h.lt_ma, lt.lt_ten, ls.ttd_ma AS trangthai,
         s.hdtkdl_tongtienthanhtoan,
         (SELECT COUNT(*)::int FROM minhchungsuco_ha_kdl mc
           WHERE mc.ycxlsc_kdl_ma = y.ycxlsc_kdl_ma) AS so_minh_chung,
         (SELECT COALESCE(SUM(ht.ht_kdl_sotienhoan), 0) FROM hoantien_kdl ht
           WHERE ht.ycxlsc_kdl_ma = y.ycxlsc_kdl_ma) AS da_hoan
  FROM yeucauxulysuco_dtq y
  JOIN hoadonkdltheokdl s ON s.hd_kdl_ma = y.hd_kdl_ma AND s.kdl_ma = y.kdl_ma
  JOIN hoadonkhudulich h ON h.hd_kdl_ma = y.hd_kdl_ma
  JOIN lichtrinh lt ON lt.lt_ma = h.lt_ma
  JOIN khachhang kh ON kh.kh_ma = h.kh_ma
  JOIN khudulich k ON k.kdl_ma = y.kdl_ma
  LEFT JOIN LATERAL (
    SELECT c.ttd_ma FROM chitiettrangthai_hdkdl_theokdl c
    WHERE c.hd_kdl_ma = y.hd_kdl_ma AND c.kdl_ma = y.kdl_ma
    ORDER BY c.cttt_hdkdl_kdl_thoidiem DESC LIMIT 1
  ) ls ON TRUE`;

const FILTER = `
  WHERE ($1::text IS NULL OR ($1 = 'chua' AND y.ycxlsc_kdl_trangthaixuly = FALSE)
      OR ($1 = 'da' AND y.ycxlsc_kdl_trangthaixuly = TRUE))
    AND ($2::text IS NULL OR y.ycxlsc_kdl_ten ILIKE '%' || $2 || '%'
      OR k.kdl_ten ILIKE '%' || $2 || '%' OR kh.kh_ten ILIKE '%' || $2 || '%'
      OR kh.kh_sdt ILIKE '%' || $2 || '%')`;

async function list(params, limit, offset, client = db) {
  const { rows } = await q(
    `${LIST_SELECT} ${FILTER} ORDER BY y.ycxlsc_kdl_thoidiemlap DESC LIMIT $3 OFFSET $4`,
    [params.trangthai, params.q, limit, offset], client
  );
  return rows;
}

async function count(params, client = db) {
  const { rows } = await q(`SELECT COUNT(*)::int AS total FROM (${LIST_SELECT} ${FILTER}) q`,
    [params.trangthai, params.q], client);
  return rows[0]?.total || 0;
}

// Chỉ khóa đúng dòng yêu cầu sự cố (không khóa lan sang hóa đơn/khách hàng/KDL đang join).
async function lockIncident(ycMa, client = db) {
  const { rows } = await q(
    `SELECT ycxlsc_kdl_ma, ycxlsc_kdl_trangthaixuly
     FROM yeucauxulysuco_dtq
     WHERE ycxlsc_kdl_ma = $1
     FOR UPDATE`,
    [ycMa], client
  );
  return rows[0] || null;
}

const markProcessed = (ycMa, client = db) => q(
  `UPDATE yeucauxulysuco_dtq
   SET ycxlsc_kdl_trangthaixuly = TRUE, ycxlsc_kdl_thoidiemxuly = NOW()
   WHERE ycxlsc_kdl_ma = $1`,
  [ycMa], client
);

module.exports = { list, count, lockIncident, markProcessed };
