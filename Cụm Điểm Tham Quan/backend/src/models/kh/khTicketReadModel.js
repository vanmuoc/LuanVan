const db = require('../../config/db');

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

module.exports = { listOrderTickets };
