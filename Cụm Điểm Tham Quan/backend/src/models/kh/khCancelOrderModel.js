const db = require('../../config/db');

const q = (sql, params, client = db) => client.query(sql, params);

// Đọc đơn (kèm điều kiện sở hữu); forUpdate = true để khóa đơn cha trước khi đọc trạng thái con.
const findOrder = async (hdMa, khMa, client = db, forUpdate = false) => (await q(
  `SELECT hd_kdl_ma, kh_ma, lt_ma, mgg_san_ma, hd_kdl_thoidiemlap, hd_kdl_tongtienphuphi
   FROM hoadonkhudulich WHERE hd_kdl_ma = $1 AND kh_ma = $2${forUpdate ? ' FOR UPDATE' : ''}`,
  [hdMa, khMa], client
)).rows[0] || null;

const getItinerary = async (ltMa, client = db) => (await q(
  `SELECT lt_ma, lt_ten, lt_mota, lt_ngaybatdau, lt_ngayketthuc
   FROM lichtrinh WHERE lt_ma = $1`,
  [ltMa], client
)).rows[0] || null;

const listSubs = async (hdMa, client = db) => (await q(
  `SELECT s.kdl_ma, k.kdl_ten, s.hdtkdl_tongtienthanhtoan, s.hdtkdl_tongtiendichvu,
          s.hdtkdl_tongtiendiemthamquan, s.hdtkdl_tongtienchieckhaudv,
          s.hdtkdl_tongtienchieckhaudtq, s.hdtkdl_tienkdlthucnhan, s.mgg_kdl_ma
   FROM hoadonkdltheokdl s JOIN khudulich k ON k.kdl_ma = s.kdl_ma
   WHERE s.hd_kdl_ma = $1 ORDER BY s.kdl_ma`,
  [hdMa], client
)).rows;

const listSubStatuses = async (hdMa, client = db) => (await q(
  `SELECT DISTINCT ON (kdl_ma) kdl_ma, ttd_ma AS trang_thai, cttt_hdkdl_kdl_thoidiem AS thoidiem
   FROM chitiettrangthai_hdkdl_theokdl WHERE hd_kdl_ma = $1
   ORDER BY kdl_ma, cttt_hdkdl_kdl_thoidiem DESC`,
  [hdMa], client
)).rows;

const getParentStatus = async (hdMa, client = db) => (await q(
  `SELECT ttd_ma AS trang_thai FROM chitiettrangthai_hdkdl
   WHERE hd_kdl_ma = $1 ORDER BY cttt_hdkdl_thoidiem DESC LIMIT 1`,
  [hdMa], client
)).rows[0] || null;

// Điều kiện (a): không có bất kỳ vé nào của đơn đã check-in.
const countCheckedIn = async (hdMa, client = db) => (await q(
  `SELECT (
     (SELECT COUNT(*)::int FROM ve_dv_kdl v JOIN hoadonkhudulich h ON h.lt_ma = v.lt_ma
      WHERE h.hd_kdl_ma = $1 AND v.ve_dv_kdl_thoidiemcheckin IS NOT NULL) +
     (SELECT COUNT(*)::int FROM ve_dtq_kdl v JOIN hoadonkhudulich h ON h.lt_ma = v.lt_ma
      WHERE h.hd_kdl_ma = $1 AND v.ve_dtq_kdl_thoidiemcheckin IS NOT NULL)
   ) AS so_da_checkin`,
  [hdMa], client
)).rows[0].so_da_checkin;

// Điều kiện (c): NOW() < MIN(thời điểm dự kiến) của toàn đơn.
const minScheduleTime = async (hdMa, client = db) => (await q(
  `SELECT MIN(t.thoidiem) AS thoidiem FROM (
     SELECT c.ctlt_dvkdl_thoidiemdukien AS thoidiem FROM chitietlichtrinh_dvkdl c
     JOIN hoadonkhudulich h ON h.lt_ma = c.lt_ma WHERE h.hd_kdl_ma = $1
     UNION ALL
     SELECT c.ctlt_dtq_thoidiemdukien FROM chitietlichtrinh_dtq c
     JOIN hoadonkhudulich h ON h.lt_ma = c.lt_ma WHERE h.hd_kdl_ma = $1
   ) t`,
  [hdMa], client
)).rows[0]?.thoidiem || null;

// Giờ nhận vé sớm nhất của từng KDL trong đơn để đối chiếu pphd_kdl_thoigiandoi riêng từng KDL.
const minScheduleTimeByKdl = async (hdMa, client = db) => (await q(
  `SELECT t.kdl_ma, MIN(t.thoidiem) AS thoidiem FROM (
     SELECT dm.kdl_ma, c.ctlt_dvkdl_thoidiemdukien AS thoidiem
     FROM chitietlichtrinh_dvkdl c
     JOIN hoadonkhudulich h ON h.lt_ma = c.lt_ma
     JOIN dichvu_kdl dv ON dv.dvkdl_ma = c.dvkdl_ma
     JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
     WHERE h.hd_kdl_ma = $1
     UNION ALL
     SELECT dm.kdl_ma, c.ctlt_dtq_thoidiemdukien AS thoidiem
     FROM chitietlichtrinh_dtq c
     JOIN hoadonkhudulich h ON h.lt_ma = c.lt_ma
     JOIN diem_tham_quan dtq ON dtq.dtq_ma = c.dtq_ma
     JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
     WHERE h.hd_kdl_ma = $1
   ) t
   GROUP BY t.kdl_ma`,
  [hdMa], client
)).rows;

// Chính sách phí hủy đang áp dụng: mốc pphd_kdl_thoigian <= NOW() gần nhất của từng KDL.
const listFeePolicies = async (kdlMas, client = db) => (await q(
  `SELECT DISTINCT ON (p.kdl_ma) p.kdl_ma, p.pphd_kdl_ten, p.pphd_kdl_phantram,
          p.pphd_kdl_thoigiandoi, p.pphd_kdl_thoigian
   FROM phuphihuydonkdl p
   WHERE p.kdl_ma = ANY($1::text[]) AND p.pphd_kdl_thoigian <= NOW()
   ORDER BY p.kdl_ma, p.pphd_kdl_thoigian DESC, p.pphd_kdl_ma DESC`,
  [kdlMas], client
)).rows;

// Tổng số vé theo (loại, sản phẩm, đối tượng, khung giờ, ngày) để hoàn tồn.
const listStockLines = async (hdMa, kdlMa, client = db) => (await q(
  `SELECT 'dich-vu' AS loai, c.dtv_ma, c.dvkdl_ma AS ma, c.kgpvkdl_ma,
          (c.ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS ngay,
          SUM(c.ctlt_dvkdl_soluong)::int AS soluong
   FROM chitietlichtrinh_dvkdl c
   JOIN hoadonkhudulich h ON h.lt_ma = c.lt_ma
   JOIN dichvu_kdl dv ON dv.dvkdl_ma = c.dvkdl_ma
   JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
   WHERE h.hd_kdl_ma = $1 AND dm.kdl_ma = $2
   GROUP BY c.dtv_ma, c.dvkdl_ma, c.kgpvkdl_ma, c.ctlt_dvkdl_thoidiemdukien
   UNION ALL
   SELECT 'diem-tham-quan', c.dtv_ma, c.dtq_ma, c.kgpvkdl_ma,
          (c.ctlt_dtq_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text,
          SUM(c.ctlt_dtq_soluong)::int
   FROM chitietlichtrinh_dtq c
   JOIN hoadonkhudulich h ON h.lt_ma = c.lt_ma
   JOIN diem_tham_quan dtq ON dtq.dtq_ma = c.dtq_ma
   JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
   WHERE h.hd_kdl_ma = $1 AND dm.kdl_ma = $2
   GROUP BY c.dtv_ma, c.dtq_ma, c.kgpvkdl_ma, c.ctlt_dtq_thoidiemdukien`,
  [hdMa, kdlMa], client
)).rows;

// Đơn quá 24 giờ chưa thanh toán và chưa từng có KDL con nào được thanh toán.
const listOverdueUnpaidOrders = async (client = db) => (await q(
  `SELECT h.hd_kdl_ma, h.kh_ma
   FROM hoadonkhudulich h
   JOIN LATERAL (
     SELECT c.ttd_ma FROM chitiettrangthai_hdkdl c
     WHERE c.hd_kdl_ma = h.hd_kdl_ma ORDER BY c.cttt_hdkdl_thoidiem DESC LIMIT 1
   ) t ON TRUE
   WHERE t.ttd_ma = 'CHO_THANH_TOAN'
     AND h.hd_kdl_thoidiemlap < NOW() - INTERVAL '24 hours'
     AND NOT EXISTS (
       SELECT 1 FROM chitiettrangthai_hdkdl_theokdl s
       WHERE s.hd_kdl_ma = h.hd_kdl_ma AND s.ttd_ma IN ('DA_THANH_TOAN', 'HOAN_THANH')
     )
   ORDER BY h.hd_kdl_ma LIMIT 50`,
  [], client
)).rows;

module.exports = {
  findOrder,
  getItinerary,
  listSubs,
  listSubStatuses,
  getParentStatus,
  countCheckedIn,
  minScheduleTime,
  minScheduleTimeByKdl,
  listFeePolicies,
  listStockLines,
  listOverdueUnpaidOrders,
};
