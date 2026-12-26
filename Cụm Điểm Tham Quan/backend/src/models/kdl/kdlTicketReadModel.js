const db = require('../../config/db');

const TICKETS = `
  SELECT 'dich-vu' AS loai, v.ve_dv_kdl_ma AS ma_ve, v.dvkdl_ma AS ma,
         v.ctlt_dvkdl_thoidiemdukien AS thoidiem, v.ve_dv_kdl_thoidiemcheckin AS checkin,
         v.ve_dv_kdl_ghichucheckin AS ghichu,
         (v.ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS ngay,
         to_char(v.ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') AS gio,
         dv.dvkdl_ten AS ten, d.dtv_ten, kd.kdv_ten, kg.kgpvkdl_ten,
         to_char(kg.kgpvkdl_batdau, 'HH24:MI') || ' - ' || to_char(kg.kgpvkdl_ketthuc, 'HH24:MI') AS khung_gio
  FROM ve_dv_kdl v
  JOIN dichvu_kdl dv ON dv.dvkdl_ma = v.dvkdl_ma
  JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
  JOIN doi_tuong_ve d ON d.dtv_ma = v.dtv_ma
  JOIN khunggiophucvu kg ON kg.kgpvkdl_ma = v.kgpvkdl_ma
  LEFT JOIN LATERAL (
    SELECT k2.kdv_ten FROM kdv_dichvu x JOIN khudichvu k2 ON k2.kdv_ma = x.kdv_ma
    WHERE x.dvkdl_ma = v.dvkdl_ma ORDER BY k2.kdv_ma LIMIT 1
  ) kd ON TRUE
  WHERE v.lt_ma = $1 AND dm.kdl_ma = $2
  UNION ALL
  SELECT 'diem-tham-quan', v.ve_dtq_kdl_ma, v.dtq_ma, v.ctlt_dtq_thoidiemdukien,
         v.ve_dtq_kdl_thoidiemcheckin, v.ve_dtq_kdl_ghichucheckin,
         (v.ctlt_dtq_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text,
         to_char(v.ctlt_dtq_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI'),
         dtq.dtq_ten, d.dtv_ten, kd.kdv_ten, kg.kgpvkdl_ten,
         to_char(kg.kgpvkdl_batdau, 'HH24:MI') || ' - ' || to_char(kg.kgpvkdl_ketthuc, 'HH24:MI')
  FROM ve_dtq_kdl v
  JOIN diem_tham_quan dtq ON dtq.dtq_ma = v.dtq_ma
  JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
  JOIN doi_tuong_ve d ON d.dtv_ma = v.dtv_ma
  JOIN khunggiophucvu kg ON kg.kgpvkdl_ma = v.kgpvkdl_ma
  LEFT JOIN khudichvu kd ON kd.kdv_ma = dtq.kdv_ma
  WHERE v.lt_ma = $1 AND dm.kdl_ma = $2
  ORDER BY thoidiem, ten`;

const listTickets = async (ltMa, kdlMa, client = db) => (await client.query(TICKETS, [ltMa, kdlMa])).rows;

const findTicketByCode = async (veMa) => (await db.query(
  `SELECT x.ma_ve, x.kdl_ma, x.hd_kdl_ma, x.lt_ten FROM (
     SELECT v.ve_dv_kdl_ma AS ma_ve, dm.kdl_ma, h.hd_kdl_ma, ht.lt_ten
     FROM ve_dv_kdl v
     JOIN dichvu_kdl dv ON dv.dvkdl_ma = v.dvkdl_ma
     JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
     JOIN hoadonkhudulich h ON h.lt_ma = v.lt_ma
     JOIN lichtrinh ht ON ht.lt_ma = h.lt_ma
     WHERE v.ve_dv_kdl_ma = $1
     UNION ALL
     SELECT v.ve_dtq_kdl_ma, dm.kdl_ma, h.hd_kdl_ma, ht.lt_ten
     FROM ve_dtq_kdl v
     JOIN diem_tham_quan dtq ON dtq.dtq_ma = v.dtq_ma
     JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
     JOIN hoadonkhudulich h ON h.lt_ma = v.lt_ma
     JOIN lichtrinh ht ON ht.lt_ma = h.lt_ma
     WHERE v.ve_dtq_kdl_ma = $1
   ) x LIMIT 1`,
  [veMa]
)).rows[0] || null;

module.exports = { listTickets, findTicketByCode };
