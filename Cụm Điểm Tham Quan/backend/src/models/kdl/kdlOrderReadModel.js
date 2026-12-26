const db = require('../../config/db');

const LATEST_SUB = `
  SELECT DISTINCT ON (hd_kdl_ma, kdl_ma) hd_kdl_ma, kdl_ma, ttd_ma, cttt_hdkdl_kdl_thoidiem
  FROM chitiettrangthai_hdkdl_theokdl
  ORDER BY hd_kdl_ma, kdl_ma, cttt_hdkdl_kdl_thoidiem DESC`;

const ORDER_SELECT = `
  SELECT s.hd_kdl_ma, s.kdl_ma, s.hdtkdl_madoisoat, s.hdtkdl_tongtienthanhtoan,
         s.hdtkdl_tienkdlthucnhan, s.hdtkdl_tongtienphuphi, s.hdtkdl_tongtiendichvu,
         s.hdtkdl_tongtiendiemthamquan, s.hdtkdl_tongtienchieckhaudv, s.hdtkdl_tongtienchieckhaudtq,
         s.hdtkdl_tongtiengiamkdl, s.hdtkdl_tongtiengiamsan,
         h.hd_kdl_thoidiemlap, h.lt_ma, ht.lt_ten, ht.lt_ngaybatdau, ht.lt_ngayketthuc,
         kh.kh_ten, kh.kh_sdt, ls.ttd_ma AS trangthai, ls.cttt_hdkdl_kdl_thoidiem AS thoidiem_trangthai,
         COALESCE(tv.tong_ve, 0) AS tong_ve, COALESCE(tv.da_checkin, 0) AS da_checkin
  FROM hoadonkdltheokdl s
  JOIN hoadonkhudulich h ON h.hd_kdl_ma = s.hd_kdl_ma
  JOIN lichtrinh ht ON ht.lt_ma = h.lt_ma
  JOIN khachhang kh ON kh.kh_ma = h.kh_ma
  LEFT JOIN (${LATEST_SUB}) ls ON ls.hd_kdl_ma = s.hd_kdl_ma AND ls.kdl_ma = s.kdl_ma
  LEFT JOIN LATERAL (
    SELECT COUNT(*)::int AS tong_ve, COUNT(x.checkin)::int AS da_checkin FROM (
      SELECT v.ve_dv_kdl_thoidiemcheckin AS checkin FROM ve_dv_kdl v
      JOIN dichvu_kdl dv ON dv.dvkdl_ma = v.dvkdl_ma
      JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
      WHERE v.lt_ma = ht.lt_ma AND dm.kdl_ma = s.kdl_ma
      UNION ALL
      SELECT v.ve_dtq_kdl_thoidiemcheckin FROM ve_dtq_kdl v
      JOIN diem_tham_quan dtq ON dtq.dtq_ma = v.dtq_ma
      JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
      WHERE v.lt_ma = ht.lt_ma AND dm.kdl_ma = s.kdl_ma
    ) x
  ) tv ON TRUE`;

const ORDER_WHERE = `
  WHERE s.kdl_ma = $1
    AND ($2::text IS NULL OR ls.ttd_ma = $2)
    AND ($3::date IS NULL OR h.hd_kdl_thoidiemlap >= $3::date)
    AND ($4::date IS NULL OR h.hd_kdl_thoidiemlap < $4::date + INTERVAL '1 day')
    AND ($5::text IS NULL OR kh.kh_ten ILIKE '%' || $5 || '%'
      OR ht.lt_ten ILIKE '%' || $5 || '%' OR s.hdtkdl_madoisoat ILIKE '%' || $5 || '%')`;

const listOrders = async (params, limit, offset) => (await db.query(
  `${ORDER_SELECT} ${ORDER_WHERE} ORDER BY h.hd_kdl_thoidiemlap DESC LIMIT $6 OFFSET $7`,
  [...params, limit, offset]
)).rows;

const countOrders = async (params) => (await db.query(
  `SELECT COUNT(*)::int AS total FROM hoadonkdltheokdl s
   JOIN hoadonkhudulich h ON h.hd_kdl_ma = s.hd_kdl_ma
   JOIN lichtrinh ht ON ht.lt_ma = h.lt_ma
   JOIN khachhang kh ON kh.kh_ma = h.kh_ma
   LEFT JOIN (${LATEST_SUB}) ls ON ls.hd_kdl_ma = s.hd_kdl_ma AND ls.kdl_ma = s.kdl_ma
   ${ORDER_WHERE}`,
  params
)).rows[0]?.total || 0;

const findOrder = async (kdlMa, hdMa) => (await db.query(
  `${ORDER_SELECT} WHERE s.kdl_ma = $1 AND s.hd_kdl_ma = $2`, [kdlMa, hdMa]
)).rows[0] || null;

// Khóa dòng phần đơn trước (1 bảng) rồi mới đọc lịch trình: 2 nhân viên không ghi chồng.
const lockSubOrder = async (hdMa, kdlMa, client = db) => {
  const sub = (await client.query(
    `SELECT hd_kdl_ma, kdl_ma, hdtkdl_madoisoat
     FROM hoadonkdltheokdl
     WHERE hd_kdl_ma = $1 AND kdl_ma = $2
     FOR UPDATE`,
    [hdMa, kdlMa]
  )).rows[0];
  if (!sub) return null;
  const order = (await client.query(
    `SELECT lt_ma FROM hoadonkhudulich WHERE hd_kdl_ma = $1`, [sub.hd_kdl_ma]
  )).rows[0] || {};
  return { ...sub, ...order };
};

module.exports = { listOrders, countOrders, findOrder, lockSubOrder };
