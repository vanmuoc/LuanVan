const db = require('../../config/db');

const LATEST_SUB = `
  SELECT DISTINCT ON (hd_kdl_ma, kdl_ma) hd_kdl_ma, kdl_ma, ttd_ma
  FROM chitiettrangthai_hdkdl_theokdl
  ORDER BY hd_kdl_ma, kdl_ma, cttt_hdkdl_kdl_thoidiem DESC`;

const listOrderTickets = async (ltMa, client = db) => (await client.query(
  `SELECT 'dich-vu' AS loai, v.ve_dv_kdl_ma AS ma_ve, v.dtv_ma, v.dvkdl_ma AS ma, v.kgpvkdl_ma,
          v.ctlt_dvkdl_thoidiemdukien AS thoidiem, v.ve_dv_kdl_thoidiemcheckin AS checkin,
          dv.dvkdl_ten AS ten, dm.kdl_ma, d.dtv_ten,
          to_char(v.ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') AS gio,
          (v.ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS ngay
   FROM ve_dv_kdl v
   JOIN dichvu_kdl dv ON dv.dvkdl_ma = v.dvkdl_ma
   JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
   JOIN doi_tuong_ve d ON d.dtv_ma = v.dtv_ma
   WHERE v.lt_ma = $1
   UNION ALL
   SELECT 'diem-tham-quan', v.ve_dtq_kdl_ma, v.dtv_ma, v.dtq_ma, v.kgpvkdl_ma,
          v.ctlt_dtq_thoidiemdukien, v.ve_dtq_kdl_thoidiemcheckin,
          dtq.dtq_ten, dm.kdl_ma, d.dtv_ten,
          to_char(v.ctlt_dtq_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI'),
          (v.ctlt_dtq_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text
   FROM ve_dtq_kdl v
   JOIN diem_tham_quan dtq ON dtq.dtq_ma = v.dtq_ma
   JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
   JOIN doi_tuong_ve d ON d.dtv_ma = v.dtv_ma
   WHERE v.lt_ma = $1
   ORDER BY ngay, gio, ten`,
  [ltMa]
)).rows;

// Vé điện tử của mọi đơn đã thanh toán thuộc khách hàng (trang "Xuất trình vé").
const listTicketsByCustomer = async (khMa) => (await db.query(
  `SELECT 'dich-vu' AS loai, v.ve_dv_kdl_ma AS ma_ve, v.dtv_ma, v.dvkdl_ma AS ma,
          v.ctlt_dvkdl_thoidiemdukien AS thoidiem, v.ve_dv_kdl_thoidiemcheckin AS checkin,
          dv.dvkdl_ten AS ten, dm.kdl_ma, d.dtv_ten, k.kdl_ten, kd.kdv_ten, kg.kgpvkdl_ten,
          to_char(kg.kgpvkdl_batdau, 'HH24:MI') || ' - ' || to_char(kg.kgpvkdl_ketthuc, 'HH24:MI') AS khung_gio,
          to_char(v.ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') AS gio,
          (v.ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS ngay,
          h.hd_kdl_ma, ht.lt_ten, ls.ttd_ma AS trang_thai
   FROM ve_dv_kdl v
   JOIN dichvu_kdl dv ON dv.dvkdl_ma = v.dvkdl_ma
   JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
   JOIN doi_tuong_ve d ON d.dtv_ma = v.dtv_ma
   JOIN hoadonkhudulich h ON h.lt_ma = v.lt_ma AND h.kh_ma = $1
   JOIN lichtrinh ht ON ht.lt_ma = h.lt_ma
   JOIN khudulich k ON k.kdl_ma = dm.kdl_ma
   JOIN khunggiophucvu kg ON kg.kgpvkdl_ma = v.kgpvkdl_ma
   LEFT JOIN (${LATEST_SUB}) ls ON ls.hd_kdl_ma = h.hd_kdl_ma AND ls.kdl_ma = dm.kdl_ma
   LEFT JOIN LATERAL (
     SELECT k2.kdv_ten FROM kdv_dichvu x JOIN khudichvu k2 ON k2.kdv_ma = x.kdv_ma
     WHERE x.dvkdl_ma = v.dvkdl_ma ORDER BY k2.kdv_ma LIMIT 1
   ) kd ON TRUE
   WHERE ls.ttd_ma IN ('DA_THANH_TOAN', 'HOAN_THANH')
   UNION ALL
   SELECT 'diem-tham-quan', v.ve_dtq_kdl_ma, v.dtv_ma, v.dtq_ma,
          v.ctlt_dtq_thoidiemdukien, v.ve_dtq_kdl_thoidiemcheckin,
          dtq.dtq_ten, dm.kdl_ma, d.dtv_ten, k.kdl_ten, kd.kdv_ten, kg.kgpvkdl_ten,
          to_char(kg.kgpvkdl_batdau, 'HH24:MI') || ' - ' || to_char(kg.kgpvkdl_ketthuc, 'HH24:MI'),
          to_char(v.ctlt_dtq_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI'),
          (v.ctlt_dtq_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text,
          h.hd_kdl_ma, ht.lt_ten, ls.ttd_ma
   FROM ve_dtq_kdl v
   JOIN diem_tham_quan dtq ON dtq.dtq_ma = v.dtq_ma
   JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
   JOIN doi_tuong_ve d ON d.dtv_ma = v.dtv_ma
   JOIN hoadonkhudulich h ON h.lt_ma = v.lt_ma AND h.kh_ma = $1
   JOIN lichtrinh ht ON ht.lt_ma = h.lt_ma
   JOIN khudulich k ON k.kdl_ma = dm.kdl_ma
   JOIN khunggiophucvu kg ON kg.kgpvkdl_ma = v.kgpvkdl_ma
   LEFT JOIN (${LATEST_SUB}) ls ON ls.hd_kdl_ma = h.hd_kdl_ma AND ls.kdl_ma = dm.kdl_ma
   LEFT JOIN khudichvu kd ON kd.kdv_ma = dtq.kdv_ma
   WHERE ls.ttd_ma IN ('DA_THANH_TOAN', 'HOAN_THANH')
   ORDER BY ngay, gio, ten`,
  [khMa]
)).rows;

module.exports = { listOrderTickets, listTicketsByCustomer };
