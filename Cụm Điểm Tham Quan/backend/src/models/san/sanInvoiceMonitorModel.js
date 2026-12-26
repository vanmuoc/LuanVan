const db = require('../../config/db');

const LATEST_PARENT = `
  SELECT DISTINCT ON (hd_kdl_ma) hd_kdl_ma, ttd_ma, cttt_hdkdl_thoidiem
  FROM chitiettrangthai_hdkdl
  ORDER BY hd_kdl_ma, cttt_hdkdl_thoidiem DESC`;

const LATEST_SUB = `
  SELECT DISTINCT ON (hd_kdl_ma, kdl_ma) hd_kdl_ma, kdl_ma, ttd_ma
  FROM chitiettrangthai_hdkdl_theokdl
  ORDER BY hd_kdl_ma, kdl_ma, cttt_hdkdl_kdl_thoidiem DESC`;

const INVOICE_SELECT = `
  SELECT h.hd_kdl_ma, h.hd_kdl_thoidiemlap, h.hd_kdl_tongtienthanhtoan, h.lt_ma,
         lt.lt_ten, kh.kh_ten, lp.ttd_ma AS trangthai, lp.cttt_hdkdl_thoidiem AS thoidiem_trangthai,
         (SELECT COUNT(*)::int FROM hoadonkdltheokdl s WHERE s.hd_kdl_ma = h.hd_kdl_ma) AS so_kdl,
         (SELECT COUNT(*)::int FROM (${LATEST_SUB}) ls
           WHERE ls.hd_kdl_ma = h.hd_kdl_ma
             AND ls.ttd_ma IN ('DA_THANH_TOAN', 'HOAN_THANH')) AS so_da_thanh_toan,
         (SELECT COUNT(*)::int FROM (${LATEST_SUB}) ls
           WHERE ls.hd_kdl_ma = h.hd_kdl_ma AND ls.ttd_ma = 'HOAN_THANH') AS so_hoan_thanh,
         (SELECT COUNT(*)::int FROM ve_dv_kdl v WHERE v.lt_ma = h.lt_ma)
           + (SELECT COUNT(*)::int FROM ve_dtq_kdl v WHERE v.lt_ma = h.lt_ma) AS tong_ve,
         (SELECT COUNT(*)::int FROM ve_dv_kdl v
           WHERE v.lt_ma = h.lt_ma AND v.ve_dv_kdl_thoidiemcheckin IS NOT NULL)
           + (SELECT COUNT(*)::int FROM ve_dtq_kdl v
             WHERE v.lt_ma = h.lt_ma AND v.ve_dtq_kdl_thoidiemcheckin IS NOT NULL) AS ve_da_checkin
  FROM hoadonkhudulich h
  JOIN lichtrinh lt ON lt.lt_ma = h.lt_ma
  JOIN khachhang kh ON kh.kh_ma = h.kh_ma
  JOIN (${LATEST_PARENT}) lp ON lp.hd_kdl_ma = h.hd_kdl_ma`;

const INVOICE_WHERE = `
  WHERE ($1::text IS NULL OR lp.ttd_ma = $1)
    AND ($2::text IS NULL OR EXISTS (
      SELECT 1 FROM hoadonkdltheokdl s WHERE s.hd_kdl_ma = h.hd_kdl_ma AND s.kdl_ma = $2))
    AND ($3::date IS NULL OR h.hd_kdl_thoidiemlap >= $3::date)
    AND ($4::date IS NULL OR h.hd_kdl_thoidiemlap < $4::date + INTERVAL '1 day')
    AND ($5::text IS NULL OR EXISTS (
      SELECT 1 FROM hoadonkdltheokdl s WHERE s.hd_kdl_ma = h.hd_kdl_ma
        AND (($5 = 'chua' AND s.pttps_ma IS NULL) OR ($5 = 'da' AND s.pttps_ma IS NOT NULL))))
    AND ($6::text IS NULL OR EXISTS (
      SELECT 1 FROM hoadonkdltheokdl s WHERE s.hd_kdl_ma = h.hd_kdl_ma
        AND (($6 = 'chua' AND s.pttg_ma IS NULL) OR ($6 = 'da' AND s.pttg_ma IS NOT NULL))))
    AND ($7::text IS NULL OR lt.lt_ten ILIKE '%' || $7 || '%' OR kh.kh_ten ILIKE '%' || $7 || '%')`;

const listInvoices = async (params, limit, offset) => (await db.query(
  `${INVOICE_SELECT} ${INVOICE_WHERE} ORDER BY h.hd_kdl_thoidiemlap DESC LIMIT $8 OFFSET $9`,
  [...params, limit, offset]
)).rows;

const countInvoices = async (params) => (await db.query(
  `SELECT COUNT(*)::int AS total FROM (${INVOICE_SELECT} ${INVOICE_WHERE}) q`,
  params
)).rows[0]?.total || 0;

const findInvoice = async (hdMa) => (await db.query(
  `SELECT h.*, lt.lt_ten, kh.kh_ten, lp.ttd_ma AS trangthai
   FROM hoadonkhudulich h
   JOIN lichtrinh lt ON lt.lt_ma = h.lt_ma
   JOIN khachhang kh ON kh.kh_ma = h.kh_ma
   JOIN (${LATEST_PARENT}) lp ON lp.hd_kdl_ma = h.hd_kdl_ma
   WHERE h.hd_kdl_ma = $1`,
  [hdMa]
)).rows[0] || null;

const listSubOrderRows = async (hdMa) => (await db.query(
  `SELECT s.hd_kdl_ma, s.kdl_ma, k.kdl_ten, s.hdtkdl_madoisoat,
          s.hdtkdl_tongtiendichvu, s.hdtkdl_tongtiendiemthamquan, s.hdtkdl_tongtienchieckhaudv,
          s.hdtkdl_tongtienchieckhaudtq, s.hdtkdl_tongtiengiamkdl, s.hdtkdl_tongtiengiamsan,
          s.hdtkdl_tongtienphuphi, s.hdtkdl_tongtienthanhtoan, s.hdtkdl_tienkdlthucnhan,
          (s.pttps_ma IS NOT NULL) AS da_tat_toan, (s.pttg_ma IS NOT NULL) AS da_tra_tro_gia,
          ls.ttd_ma AS trangthai
   FROM hoadonkdltheokdl s
   JOIN khudulich k ON k.kdl_ma = s.kdl_ma
   LEFT JOIN (${LATEST_SUB}) ls ON ls.hd_kdl_ma = s.hd_kdl_ma AND ls.kdl_ma = s.kdl_ma
   WHERE s.hd_kdl_ma = $1 ORDER BY s.kdl_ma`,
  [hdMa]
)).rows;

const listTicketsByLt = async (ltMa) => (await db.query(
  `SELECT 'dich-vu' AS loai, v.ve_dv_kdl_ma AS ma_ve, dm.kdl_ma, dv.dvkdl_ten AS ten,
          v.ctlt_dvkdl_thoidiemdukien AS thoidiem, v.ve_dv_kdl_thoidiemcheckin AS checkin
   FROM ve_dv_kdl v
   JOIN dichvu_kdl dv ON dv.dvkdl_ma = v.dvkdl_ma
   JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
   WHERE v.lt_ma = $1
   UNION ALL
   SELECT 'diem-tham-quan', v.ve_dtq_kdl_ma, dm.kdl_ma, dtq.dtq_ten,
          v.ctlt_dtq_thoidiemdukien, v.ve_dtq_kdl_thoidiemcheckin
   FROM ve_dtq_kdl v
   JOIN diem_tham_quan dtq ON dtq.dtq_ma = v.dtq_ma
   JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
   WHERE v.lt_ma = $1
   ORDER BY thoidiem`,
  [ltMa]
)).rows;

const listKdlOptions = async () => (await db.query(
  `SELECT kdl_ma, kdl_ten FROM khudulich ORDER BY kdl_ten`
)).rows;

const SEPAY_WHERE = `
  WHERE ($1::text IS NULL OR gdsp_loaigiaodich = $1)
    AND ($2::boolean IS NULL OR gdsp_dakhop = $2)
    AND ($3::date IS NULL OR gdsp_thoidiemgiaodich >= $3::date)
    AND ($4::date IS NULL OR gdsp_thoidiemgiaodich < $4::date + INTERVAL '1 day')
    AND ($5::text IS NULL OR gdsp_noidung ILIKE '%' || $5 || '%'
      OR gdsp_madoisoat ILIKE '%' || $5 || '%' OR gdsp_mathamchieu ILIKE '%' || $5 || '%')`;

const SEPAY_FIELDS = `gdsp_sepay_id, gdsp_nganhang, gdsp_sotaikhoan, gdsp_loaigiaodich, gdsp_sotien,
  gdsp_noidung, gdsp_madoisoat, gdsp_mathamchieu, gdsp_thoidiemgiaodich, gdsp_thoidiemnhan,
  gdsp_dakhop, gdsp_ketqua`;

const listTransactions = async (params, limit, offset) => (await db.query(
  `SELECT ${SEPAY_FIELDS} FROM giaodich_sepay ${SEPAY_WHERE}
   ORDER BY gdsp_thoidiemgiaodich DESC, gdsp_thoidiemnhan DESC LIMIT $6 OFFSET $7`,
  [...params, limit, offset]
)).rows;

const countTransactions = async (params) => (await db.query(
  `SELECT COUNT(*)::int AS total FROM giaodich_sepay ${SEPAY_WHERE}`,
  params
)).rows[0]?.total || 0;

module.exports = {
  listInvoices,
  countInvoices,
  findInvoice,
  listSubOrderRows,
  listTicketsByLt,
  listKdlOptions,
  listTransactions,
  countTransactions,
};
