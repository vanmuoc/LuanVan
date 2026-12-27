const db = require('../../config/db');

const ORDER_LINES_SQL = `
  SELECT 'dich-vu' AS loai, c.dtv_ma, c.dvkdl_ma AS ma, c.kgpvkdl_ma,
         c.ctlt_dvkdl_thoidiemdukien AS thoidiem,
         (c.ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS ngay,
         to_char(c.ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') AS gio,
         c.ctlt_dvkdl_soluong AS soluong, c.ctlt_dvkdl_dongia AS snapshot_dongia,
         c.ctlt_dvkdl_thanhtien AS snapshot_thanhtien, c.ctlt_dvkdl_tongtienchieckhau AS snapshot_chieckhau,
         dv.dvkdl_ten AS ten, dv.ndv_ma, kdl.kdl_ma, kdl.kdl_ten, d.dtv_ten,
         k.kgpvkdl_ten, k.kgpvkdl_batdau, k.kgpvkdl_ketthuc, g.gia, p.pcks_phantram
  FROM chitietlichtrinh_dvkdl c
  JOIN dichvu_kdl dv ON dv.dvkdl_ma = c.dvkdl_ma
  JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
  JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
  JOIN doi_tuong_ve d ON d.dtv_ma = c.dtv_ma
  JOIN khunggiophucvu k ON k.kgpvkdl_ma = c.kgpvkdl_ma
  LEFT JOIN LATERAL (
    SELECT gd.gdvkdl_gia AS gia FROM gia_dvkdl gd
    WHERE gd.dtv_ma = c.dtv_ma AND gd.dvkdl_ma = c.dvkdl_ma AND gd.kgpvkdl_ma = c.kgpvkdl_ma
    ORDER BY gd.gdvkdl_thoidiem DESC LIMIT 1
  ) g ON TRUE
  LEFT JOIN LATERAL (
    SELECT pc.pcks_phantram FROM phichieckhausan pc
    WHERE pc.ndv_ma = dv.ndv_ma AND pc.pcks_thoidiem <= NOW() ORDER BY pc.pcks_thoidiem DESC LIMIT 1
  ) p ON TRUE
  WHERE c.lt_ma = $1
  UNION ALL
  SELECT 'diem-tham-quan', c.dtv_ma, c.dtq_ma, c.kgpvkdl_ma,
         c.ctlt_dtq_thoidiemdukien,
         (c.ctlt_dtq_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text,
         to_char(c.ctlt_dtq_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI'),
         c.ctlt_dtq_soluong, c.ctlt_dtq_dongia,
         c.ctlt_dtq_thanhtien, c.ctlt_dtq_tongtienchieckhau,
         dtq.dtq_ten, dtq.ndv_ma, kdl.kdl_ma, kdl.kdl_ten, d.dtv_ten,
         k.kgpvkdl_ten, k.kgpvkdl_batdau, k.kgpvkdl_ketthuc, g.gia, p.pcks_phantram
  FROM chitietlichtrinh_dtq c
  JOIN diem_tham_quan dtq ON dtq.dtq_ma = c.dtq_ma
  JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
  JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
  JOIN doi_tuong_ve d ON d.dtv_ma = c.dtv_ma
  JOIN khunggiophucvu k ON k.kgpvkdl_ma = c.kgpvkdl_ma
  LEFT JOIN LATERAL (
    SELECT gd.gtq_gia AS gia FROM giathamquan gd
    WHERE gd.dtv_ma = c.dtv_ma AND gd.dtq_ma = c.dtq_ma AND gd.kgpvkdl_ma = c.kgpvkdl_ma
    ORDER BY gd.gtq_thoidiem DESC LIMIT 1
  ) g ON TRUE
  LEFT JOIN LATERAL (
    SELECT pc.pcks_phantram FROM phichieckhausan pc
    WHERE pc.ndv_ma = dtq.ndv_ma AND pc.pcks_thoidiem <= NOW() ORDER BY pc.pcks_thoidiem DESC LIMIT 1
  ) p ON TRUE
  WHERE c.lt_ma = $1`;

const loadOrderLines = async (ltMa, client = db) => (await client.query(
  `SELECT * FROM (${ORDER_LINES_SQL}) lines ORDER BY ngay, gio, ten`,
  [ltMa]
)).rows;

const LIST_SQL = `
  SELECT h.*, t.ttd_ma AS trangthai, t.cttt_hdkdl_thoidiem AS thoidiemtrangthai,
         lt.lt_ten, lt.lt_ngaybatdau, lt.lt_ngayketthuc
  FROM hoadonkhudulich h
  JOIN lichtrinh lt ON lt.lt_ma = h.lt_ma
  JOIN LATERAL (
    SELECT c.ttd_ma, c.cttt_hdkdl_thoidiem FROM chitiettrangthai_hdkdl c
    WHERE c.hd_kdl_ma = h.hd_kdl_ma ORDER BY c.cttt_hdkdl_thoidiem DESC LIMIT 1
  ) t ON TRUE
  WHERE h.kh_ma = $1 AND ($2::text IS NULL OR t.ttd_ma = $2)`;

const countByCustomer = async (khMa, status, client = db) => (await client.query(
  `SELECT COUNT(*)::int AS total FROM (${LIST_SQL}) q`,
  [khMa, status]
)).rows[0]?.total || 0;

const listByCustomer = async (khMa, { status, limit, offset }, client = db) => (await client.query(
  `${LIST_SQL} ORDER BY h.hd_kdl_thoidiemlap DESC LIMIT $3 OFFSET $4`,
  [khMa, status, limit, offset]
)).rows;

const findOwnedOrder = async (hdMa, khMa, client = db) => (await client.query(
  `SELECT h.*, lt.lt_ten, lt.lt_ngaybatdau, lt.lt_ngayketthuc
   FROM hoadonkhudulich h JOIN lichtrinh lt ON lt.lt_ma = h.lt_ma
   WHERE h.hd_kdl_ma = $1 AND h.kh_ma = $2`,
  [hdMa, khMa]
)).rows[0] || null;

const listSubOrders = async (hdMa, client = db) => (await client.query(
  `SELECT s.*, k.kdl_ten FROM hoadonkdltheokdl s JOIN khudulich k ON k.kdl_ma = s.kdl_ma
   WHERE s.hd_kdl_ma = $1 ORDER BY s.kdl_ma`,
  [hdMa]
)).rows;

const listParentStatuses = async (hdMa, client = db) => (await client.query(
  `SELECT ttd_ma, cttt_hdkdl_thoidiem AS thoidiem, cttt_hdkdl_ghichu AS ghichu
   FROM chitiettrangthai_hdkdl WHERE hd_kdl_ma = $1 ORDER BY cttt_hdkdl_thoidiem`,
  [hdMa]
)).rows;

const listSubStatuses = async (hdMa, client = db) => (await client.query(
  `SELECT kdl_ma, ttd_ma, cttt_hdkdl_kdl_thoidiem AS thoidiem, cttt_hdkdl_kdl_ghichu AS ghichu
   FROM chitiettrangthai_hdkdl_theokdl WHERE hd_kdl_ma = $1 ORDER BY cttt_hdkdl_kdl_thoidiem`,
  [hdMa]
)).rows;

const listBankInfos = async (hdMa, client = db) => (await client.query(
  `SELECT s.kdl_ma, s.hdtkdl_madoisoat, t.ttnt_kdl_sotaikhoan, t.ttnt_kdl_tenchutaikhoan,
          n.nhg_ten, n.nhg_bin
   FROM hoadonkdltheokdl s
   JOIN LATERAL (
     SELECT x.ttnt_kdl_sotaikhoan, x.ttnt_kdl_tenchutaikhoan, x.nhg_ma
     FROM thongtinnhantien_kdl x
     WHERE x.kdl_ma = s.kdl_ma AND x.ttnt_kdl_macdinh = TRUE
     ORDER BY x.ttnt_kdl_sotaikhoan LIMIT 1
   ) t ON TRUE
   JOIN nganhang n ON n.nhg_ma = t.nhg_ma
   WHERE s.hd_kdl_ma = $1`,
  [hdMa]
)).rows;

module.exports = {
  loadOrderLines,
  countByCustomer,
  listByCustomer,
  findOwnedOrder,
  listSubOrders,
  listParentStatuses,
  listSubStatuses,
  listBankInfos,
};
