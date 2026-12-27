const db = require('../../config/db');
const q = (sql, params, client = db) => client.query(sql, params);
const rowsOf = async (sql, params, client) => (await q(sql, params, client)).rows;

// Trạng thái mới nhất của phần đơn KDL (cột thật: cttt_hdkdl_kdl_thoidiem)
const LATEST_SUB = `LEFT JOIN LATERAL (
  SELECT c.ttd_ma, c.cttt_hdkdl_kdl_thoidiem FROM chitiettrangthai_hdkdl_theokdl c
  WHERE c.hd_kdl_ma = s.hd_kdl_ma AND c.kdl_ma = s.kdl_ma
  ORDER BY c.cttt_hdkdl_kdl_thoidiem DESC LIMIT 1) ls ON TRUE`;
const NO_OPEN_INCIDENT = `NOT EXISTS (SELECT 1 FROM yeucauxulysuco_dtq y
  WHERE y.hd_kdl_ma = s.hd_kdl_ma AND y.kdl_ma = s.kdl_ma AND y.ycxlsc_kdl_trangthaixuly = FALSE)`;

const listEligibleFeeRows = (kdlMa, client = db) => rowsOf(
  `SELECT s.hd_kdl_ma, s.kdl_ma, s.hdtkdl_madoisoat, s.hdtkdl_tongtienchieckhaudv,
     s.hdtkdl_tongtienchieckhaudtq, s.hdtkdl_tongtienphuphi, s.hdtkdl_tienkdlthucnhan,
     h.hd_kdl_thoidiemlap, lt.lt_ten, kh.kh_ten, ls.ttd_ma AS trangthai,
     ls.cttt_hdkdl_kdl_thoidiem AS thoidiem_trangthai
   FROM hoadonkdltheokdl s JOIN hoadonkhudulich h ON h.hd_kdl_ma = s.hd_kdl_ma
   JOIN lichtrinh lt ON lt.lt_ma = h.lt_ma JOIN khachhang kh ON kh.kh_ma = h.kh_ma
   ${LATEST_SUB}
   WHERE s.kdl_ma = $1 AND s.pttps_ma IS NULL
     AND (
       (ls.ttd_ma = 'HOAN_THANH'
         AND (s.hdtkdl_tongtienchieckhaudv + s.hdtkdl_tongtienchieckhaudtq) > 0)
       OR (ls.ttd_ma = 'DA_HUY'
         AND (s.hdtkdl_tongtienphuphi - s.hdtkdl_tienkdlthucnhan) > 0)
     )
     AND ${NO_OPEN_INCIDENT}
   ORDER BY h.hd_kdl_thoidiemlap DESC, s.hd_kdl_ma`, [kdlMa], client
);
const listEligibleSubsidyRows = (kdlMa, client = db) => rowsOf(
  `SELECT s.hd_kdl_ma, s.kdl_ma, s.hdtkdl_madoisoat, s.hdtkdl_tongtiengiamsan,
     s.hdtkdl_tongtienthanhtoan, h.hd_kdl_thoidiemlap, lt.lt_ten, kh.kh_ten,
     ls.ttd_ma AS trangthai, ls.cttt_hdkdl_kdl_thoidiem AS thoidiem_trangthai
   FROM hoadonkdltheokdl s JOIN hoadonkhudulich h ON h.hd_kdl_ma = s.hd_kdl_ma
   JOIN lichtrinh lt ON lt.lt_ma = h.lt_ma JOIN khachhang kh ON kh.kh_ma = h.kh_ma
   ${LATEST_SUB}
   WHERE s.kdl_ma = $1 AND s.pttg_ma IS NULL AND s.hdtkdl_tongtiengiamsan > 0
     AND ls.ttd_ma = 'HOAN_THANH'
   ORDER BY h.hd_kdl_thoidiemlap DESC, s.hd_kdl_ma`, [kdlMa], client
);
const lockSubs = (kdlMa, hdList, client = db) => rowsOf(
  `SELECT hd_kdl_ma, kdl_ma FROM hoadonkdltheokdl WHERE kdl_ma = $1 AND hd_kdl_ma = ANY($2::text[])
   ORDER BY hd_kdl_ma, kdl_ma FOR UPDATE`, [kdlMa, hdList], client
);

const insertFeeTicket = (d, c = db) => q(
  `INSERT INTO phieutattoanphisan (pttps_ma, pttps_thoidiemtao, pttps_tongtien, pttps_trangthai,
     pttps_ghichu, kdl_ma, nhg_ma, stmdtdl_ma, ttnt_stmdtdl_sotaikhoan)
   VALUES ($1, NOW(), $2, FALSE, $3, $4, $5, $6, $7)`,
  [d.ma, d.tongtien, d.ghichu, d.kdl_ma, d.nhg_ma, d.stmdtdl_ma, d.ttnt_stmdtdl_sotaikhoan], c
);
const insertSubsidyTicket = (d, c = db) => q(
  `INSERT INTO phieutrogiagiamgiasan (pttg_ma, pttg_thoidiemtao, pttg_tongtien, pttg_trangthai,
     pttg_ghichu, stmdtdl_ma, kdl_ma, nhg_ma, ttnt_kdl_sotaikhoan)
   VALUES ($1, NOW(), $2, FALSE, $3, $4, $5, $6, $7)`,
  [d.ma, d.tongtien, d.ghichu, d.stmdtdl_ma, d.kdl_ma, d.nhg_ma, d.ttnt_kdl_sotaikhoan], c
);
const attachFee = (ma, kdlMa, hdList, c = db) => q(
  'UPDATE hoadonkdltheokdl SET pttps_ma = $1 WHERE kdl_ma = $2 AND hd_kdl_ma = ANY($3::text[])',
  [ma, kdlMa, hdList], c
);
const attachSubsidy = (ma, kdlMa, hdList, c = db) => q(
  'UPDATE hoadonkdltheokdl SET pttg_ma = $1 WHERE kdl_ma = $2 AND hd_kdl_ma = ANY($3::text[])',
  [ma, kdlMa, hdList], c
);
const unlinkFee = (ma, c = db) => q('UPDATE hoadonkdltheokdl SET pttps_ma = NULL WHERE pttps_ma = $1', [ma], c);
const unlinkSubsidy = (ma, c = db) => q('UPDATE hoadonkdltheokdl SET pttg_ma = NULL WHERE pttg_ma = $1', [ma], c);
const deleteFeeUnpaid = (ma, c = db) => q(
  'DELETE FROM phieutattoanphisan WHERE pttps_ma = $1 AND pttps_trangthai = FALSE', [ma], c
);
const deleteSubsidyUnpaid = (ma, c = db) => q(
  'DELETE FROM phieutrogiagiamgiasan WHERE pttg_ma = $1 AND pttg_trangthai = FALSE', [ma], c
);
const markFeePaid = (ma, c = db) => q(
  'UPDATE phieutattoanphisan SET pttps_trangthai = TRUE, pttps_thoidiemthanhtoan = NOW() WHERE pttps_ma = $1', [ma], c
);
const markSubsidyPaid = (ma, c = db) => q(
  'UPDATE phieutrogiagiamgiasan SET pttg_trangthai = TRUE, pttg_thoidiemthanhtoan = NOW() WHERE pttg_ma = $1', [ma], c
);

module.exports = {
  listEligibleFeeRows, listEligibleSubsidyRows, lockSubs,
  insertFeeTicket, insertSubsidyTicket, attachFee, attachSubsidy,
  unlinkFee, unlinkSubsidy, deleteFeeUnpaid, deleteSubsidyUnpaid,
  markFeePaid, markSubsidyPaid,
};
