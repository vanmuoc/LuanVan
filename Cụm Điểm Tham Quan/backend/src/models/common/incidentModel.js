const db = require('../../config/db');
const q = (sql, params, client = db) => client.query(sql, params);

const INCIDENT_SELECT = `
  SELECT y.ycxlsc_kdl_ma, y.ycxlsc_kdl_ten, y.ycxlsc_kdl_mota, y.ycxlsc_kdl_thoidiemlap,
         y.ycxlsc_kdl_trangthaixuly, y.ycxlsc_kdl_thoidiemxuly, y.hd_kdl_ma, y.kdl_ma,
         k.kdl_ten, kh.kh_ma, kh.kh_ten, kh.kh_sdt, h.lt_ma, lt.lt_ten, ls.ttd_ma AS trangthai,
         s.hdtkdl_tongtienthanhtoan,
         (SELECT COALESCE(json_agg(json_build_object(
            'hinh_anh', mc.mcsc_kdl_hinhanh, 'mota', mc.mcsc_kdl_mota,
            'thoidiem', mc.mcsc_kdl_thoidiem) ORDER BY mc.mcsc_kdl_thoidiem), '[]'::json)
          FROM minhchungsuco_ha_kdl mc WHERE mc.ycxlsc_kdl_ma = y.ycxlsc_kdl_ma) AS minh_chung,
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

async function findOwnedSub(hdMa, kdlMa, khMa, client = db, forUpdate = false) {
  const { rows } = await q(
    `SELECT s.hd_kdl_ma, s.kdl_ma, s.hdtkdl_tongtienthanhtoan, s.hdtkdl_tongtienphuphi,
            k.kdl_ten, h.kh_ma, kh.kh_ten, h.lt_ma, lt.lt_ten
     FROM hoadonkdltheokdl s
     JOIN hoadonkhudulich h ON h.hd_kdl_ma = s.hd_kdl_ma
     JOIN lichtrinh lt ON lt.lt_ma = h.lt_ma
     JOIN khachhang kh ON kh.kh_ma = h.kh_ma
     JOIN khudulich k ON k.kdl_ma = s.kdl_ma
     WHERE s.hd_kdl_ma = $1 AND s.kdl_ma = $2 AND h.kh_ma = $3
     ${forUpdate ? 'FOR UPDATE' : ''}`,
    [hdMa, kdlMa, khMa], client
  );
  return rows[0] || null;
}

async function latestSubStatus(hdMa, kdlMa, client = db) {
  const { rows } = await q(
    `SELECT ttd_ma FROM chitiettrangthai_hdkdl_theokdl
     WHERE hd_kdl_ma = $1 AND kdl_ma = $2
     ORDER BY cttt_hdkdl_kdl_thoidiem DESC LIMIT 1`,
    [hdMa, kdlMa], client
  );
  return rows[0]?.ttd_ma || null;
}

async function hasOpenIncident(hdMa, kdlMa, client = db) {
  const { rows } = await q(
    `SELECT 1 FROM yeucauxulysuco_dtq
     WHERE hd_kdl_ma = $1 AND kdl_ma = $2 AND ycxlsc_kdl_trangthaixuly = FALSE LIMIT 1`,
    [hdMa, kdlMa], client
  );
  return rows.length > 0;
}

const insertIncident = (data, client = db) => q(
  `INSERT INTO yeucauxulysuco_dtq (ycxlsc_kdl_ma, ycxlsc_kdl_ten, ycxlsc_kdl_mota,
     ycxlsc_kdl_thoidiemlap, ycxlsc_kdl_trangthaixuly, hd_kdl_ma, kdl_ma)
   VALUES ($1, $2, $3, NOW(), FALSE, $4, $5)`,
  [data.ma, data.ten, data.mota, data.hd_kdl_ma, data.kdl_ma], client
);

const insertProof = (data, client = db) => q(
  `INSERT INTO minhchungsuco_ha_kdl (mcsc_kdl_ma, mcsc_kdl_ten, mcsc_kdl_hinhanh,
     mcsc_kdl_mota, mcsc_kdl_thoidiem, ycxlsc_kdl_ma)
   VALUES ($1, $2, $3, $4, NOW(), $5)`,
  [data.ma, data.ten, data.hinh_anh, data.mota, data.ycxlsc_kdl_ma], client
);

async function listForOrder(hdMa, client = db) {
  const { rows } = await q(
    `${INCIDENT_SELECT} WHERE y.hd_kdl_ma = $1 ORDER BY y.ycxlsc_kdl_thoidiemlap DESC`, [hdMa], client
  );
  return rows;
}

async function listForSub(hdMa, kdlMa, client = db) {
  const { rows } = await q(
    `${INCIDENT_SELECT} WHERE y.hd_kdl_ma = $1 AND y.kdl_ma = $2 ORDER BY y.ycxlsc_kdl_thoidiemlap DESC`,
    [hdMa, kdlMa], client
  );
  return rows;
}

async function listForKh(khMa, params, limit, offset, client = db) {
  const { rows } = await q(
    `${INCIDENT_SELECT}
     WHERE h.kh_ma = $1
       AND ($2::text IS NULL OR ($2 = 'chua' AND y.ycxlsc_kdl_trangthaixuly = FALSE)
         OR ($2 = 'da' AND y.ycxlsc_kdl_trangthaixuly = TRUE))
     ORDER BY y.ycxlsc_kdl_thoidiemlap DESC LIMIT $3 OFFSET $4`,
    [khMa, params.trangthai, limit, offset], client
  );
  return rows;
}

async function countForKh(khMa, params, client = db) {
  const { rows } = await q(
    `SELECT COUNT(*)::int AS total FROM yeucauxulysuco_dtq y
     JOIN hoadonkhudulich h ON h.hd_kdl_ma = y.hd_kdl_ma
     WHERE h.kh_ma = $1
       AND ($2::text IS NULL OR ($2 = 'chua' AND y.ycxlsc_kdl_trangthaixuly = FALSE)
         OR ($2 = 'da' AND y.ycxlsc_kdl_trangthaixuly = TRUE))`,
    [khMa, params.trangthai], client
  );
  return rows[0]?.total || 0;
}

async function findDetail(ycMa, client = db) {
  const { rows } = await q(`${INCIDENT_SELECT} WHERE y.ycxlsc_kdl_ma = $1`, [ycMa], client);
  return rows[0] || null;
}

module.exports = {
  findOwnedSub,
  latestSubStatus,
  hasOpenIncident,
  insertIncident,
  insertProof,
  listForOrder,
  listForSub,
  listForKh,
  countForKh,
  findDetail,
};
