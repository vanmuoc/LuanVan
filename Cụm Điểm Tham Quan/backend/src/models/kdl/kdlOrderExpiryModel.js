const db = require('../../config/db');

// Các phần đơn đã thanh toán nhưng đã qua MAX(ngày dự kiến + giờ kết thúc ca cuối) của KDL.
const listExpiredSubOrders = async (client = db) => (await client.query(
  `SELECT s.hd_kdl_ma, s.kdl_ma
   FROM hoadonkdltheokdl s
   JOIN hoadonkhudulich h ON h.hd_kdl_ma = s.hd_kdl_ma
   JOIN (
     SELECT DISTINCT ON (hd_kdl_ma, kdl_ma) hd_kdl_ma, kdl_ma, ttd_ma
     FROM chitiettrangthai_hdkdl_theokdl
     ORDER BY hd_kdl_ma, kdl_ma, cttt_hdkdl_kdl_thoidiem DESC
   ) ls ON ls.hd_kdl_ma = s.hd_kdl_ma AND ls.kdl_ma = s.kdl_ma
   JOIN LATERAL (
     SELECT MAX(x.moc) AS moc FROM (
       SELECT ((c.ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + kg.kgpvkdl_ketthuc) AS moc
       FROM chitietlichtrinh_dvkdl c
       JOIN dichvu_kdl dv ON dv.dvkdl_ma = c.dvkdl_ma
       JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
       JOIN khunggiophucvu kg ON kg.kgpvkdl_ma = c.kgpvkdl_ma
       WHERE c.lt_ma = h.lt_ma AND dm.kdl_ma = s.kdl_ma
       UNION ALL
       SELECT ((c.ctlt_dtq_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + kg.kgpvkdl_ketthuc)
       FROM chitietlichtrinh_dtq c
       JOIN diem_tham_quan dtq ON dtq.dtq_ma = c.dtq_ma
       JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
       JOIN khunggiophucvu kg ON kg.kgpvkdl_ma = c.kgpvkdl_ma
       WHERE c.lt_ma = h.lt_ma AND dm.kdl_ma = s.kdl_ma
     ) x
   ) ex ON TRUE
   WHERE ls.ttd_ma = 'DA_THANH_TOAN' AND ex.moc IS NOT NULL
     AND (ex.moc AT TIME ZONE 'Asia/Ho_Chi_Minh') < NOW()
   ORDER BY s.hd_kdl_ma, s.kdl_ma`,
  []
)).rows;

// Dùng cho nút "Chốt hoàn tất quá giờ" thủ công: đã qua ca cuối của KDL trong đơn chưa?
const hasPassedLastShift = async (hdMa, kdlMa, client = db) => (await client.query(
  `SELECT (MAX(x.moc) IS NOT NULL
           AND (MAX(x.moc) AT TIME ZONE 'Asia/Ho_Chi_Minh') <= NOW()) AS qua_gio
   FROM hoadonkhudulich h
   JOIN LATERAL (
     SELECT ((c.ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + kg.kgpvkdl_ketthuc) AS moc
     FROM chitietlichtrinh_dvkdl c
     JOIN dichvu_kdl dv ON dv.dvkdl_ma = c.dvkdl_ma
     JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
     JOIN khunggiophucvu kg ON kg.kgpvkdl_ma = c.kgpvkdl_ma
     WHERE c.lt_ma = h.lt_ma AND dm.kdl_ma = $2
     UNION ALL
     SELECT ((c.ctlt_dtq_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + kg.kgpvkdl_ketthuc)
     FROM chitietlichtrinh_dtq c
     JOIN diem_tham_quan dtq ON dtq.dtq_ma = c.dtq_ma
     JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
     JOIN khunggiophucvu kg ON kg.kgpvkdl_ma = c.kgpvkdl_ma
     WHERE c.lt_ma = h.lt_ma AND dm.kdl_ma = $2
   ) x ON TRUE
   WHERE h.hd_kdl_ma = $1`,
  [hdMa, kdlMa]
)).rows[0] || { qua_gio: false };

module.exports = { listExpiredSubOrders, hasPassedLastShift };
