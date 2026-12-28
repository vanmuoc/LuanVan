const db = require('../../config/db');

const q = (sql, params, client = db) => client.query(sql, params);

// Khóa toàn bộ dòng con theo thứ tự kdl_ma: cùng thứ tự khóa với webhook SePay → không deadlock,
// và không thể vừa "hủy" vừa "xác nhận thanh toán" trên cùng một phần đơn.
const lockSubs = (hdMa, client = db) => q(
  `SELECT kdl_ma FROM hoadonkdltheokdl WHERE hd_kdl_ma = $1 ORDER BY kdl_ma FOR UPDATE`,
  [hdMa], client
);

// NC-04: đơn đang giữ chỗ đã quá hạn thanh toán + ân hạn mà chưa KDL nào trả tiền.
// Truyền khMa để chỉ quét đơn của một khách (hủy lazy trước khi kiểm tra đặt đơn mới).
const listExpiredHeldOrders = async (seconds, khMa = null, client = db) => (await q(
  `SELECT h.hd_kdl_ma, h.kh_ma
   FROM hoadonkhudulich h
   JOIN LATERAL (
     SELECT c.ttd_ma FROM chitiettrangthai_hdkdl c
     WHERE c.hd_kdl_ma = h.hd_kdl_ma ORDER BY c.cttt_hdkdl_thoidiem DESC LIMIT 1
   ) t ON TRUE
   WHERE t.ttd_ma = 'CHO_THANH_TOAN'
     AND h.hd_kdl_thoidiemlap < NOW() - ($1::int * INTERVAL '1 second')
     AND ($2::text IS NULL OR h.kh_ma = $2)
     AND NOT EXISTS (
       SELECT 1 FROM chitiettrangthai_hdkdl_theokdl s
       WHERE s.hd_kdl_ma = h.hd_kdl_ma AND s.ttd_ma IN ('DA_THANH_TOAN', 'HOAN_THANH')
     )
   ORDER BY h.hd_kdl_thoidiemlap
   LIMIT 50`,
  [seconds, khMa], client
)).rows;

module.exports = { lockSubs, listExpiredHeldOrders };
