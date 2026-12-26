const db = require('../../config/db');

const DV_LIST = `SELECT 'dich-vu' AS loai, c.lt_ma, c.dvkdl_ma AS ma, c.dtv_ma, c.kgpvkdl_ma,
       c.ctlt_dvkdl_thoidiemdukien AS thoidiemdukien,
       to_char(c.ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS thoidiem_key,
       to_char(c.ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') AS gio,
       (c.ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS ngay_vn,
       c.ctlt_dvkdl_soluong AS soluong, c.ctlt_dvkdl_dongia AS dongia,
       c.ctlt_dvkdl_thanhtien AS thanhtien, c.ctlt_dvkdl_tongtienchieckhau AS tongtienchieckhau,
       c.ctlt_dvkdl_ghichu AS ghichu,
       dv.dvkdl_ten AS ten, d.dtv_ten AS dtv_ten, k.kgpvkdl_ten AS kgpvkdl_ten,
       k.kgpvkdl_batdau AS gio_bat_dau, k.kgpvkdl_ketthuc AS gio_ket_thuc,
       kdl.kdl_ma, kdl.kdl_ten
FROM chitietlichtrinh_dvkdl c
JOIN dichvu_kdl dv ON dv.dvkdl_ma = c.dvkdl_ma
JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
JOIN doi_tuong_ve d ON d.dtv_ma = c.dtv_ma
JOIN khunggiophucvu k ON k.kgpvkdl_ma = c.kgpvkdl_ma`;

const DTQ_LIST = `SELECT 'diem-tham-quan' AS loai, c.lt_ma, c.dtq_ma AS ma, c.dtv_ma, c.kgpvkdl_ma,
       c.ctlt_dtq_thoidiemdukien AS thoidiemdukien,
       to_char(c.ctlt_dtq_thoidiemdukien AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS thoidiem_key,
       to_char(c.ctlt_dtq_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') AS gio,
       (c.ctlt_dtq_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS ngay_vn,
       c.ctlt_dtq_soluong AS soluong, c.ctlt_dtq_dongia AS dongia,
       c.ctlt_dtq_thanhtien AS thanhtien, c.ctlt_dtq_tongtienchieckhau AS tongtienchieckhau,
       c.ctlt_dtq_ghichu AS ghichu,
       dtq.dtq_ten AS ten, d.dtv_ten AS dtv_ten, k.kgpvkdl_ten AS kgpvkdl_ten,
       k.kgpvkdl_batdau AS gio_bat_dau, k.kgpvkdl_ketthuc AS gio_ket_thuc,
       kdl.kdl_ma, kdl.kdl_ten
FROM chitietlichtrinh_dtq c
JOIN diem_tham_quan dtq ON dtq.dtq_ma = c.dtq_ma
JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
JOIN doi_tuong_ve d ON d.dtv_ma = c.dtv_ma
JOIN khunggiophucvu k ON k.kgpvkdl_ma = c.kgpvkdl_ma`;

const listDichVuByLts = async (ltMas, client = db) => (await client.query(
  `${DV_LIST} WHERE c.lt_ma = ANY($1::text[]) ORDER BY c.ctlt_dvkdl_thoidiemdukien, dv.dvkdl_ten`,
  [ltMas]
)).rows;

const listDtqByLts = async (ltMas, client = db) => (await client.query(
  `${DTQ_LIST} WHERE c.lt_ma = ANY($1::text[]) ORDER BY c.ctlt_dtq_thoidiemdukien, dtq.dtq_ten`,
  [ltMas]
)).rows;

const findDichVuItem = async (key, client = db) => (await client.query(
  `SELECT dtv_ma, dvkdl_ma, kgpvkdl_ma,
          to_char(ctlt_dvkdl_thoidiemdukien AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS thoidiem
   FROM chitietlichtrinh_dvkdl
   WHERE lt_ma = $1 AND dvkdl_ma = $2 AND dtv_ma = $3 AND kgpvkdl_ma = $4
     AND ctlt_dvkdl_thoidiemdukien = $5::timestamptz
   LIMIT 1`,
  [key.lt_ma, key.ma, key.dtv_ma, key.kgpvkdl_ma, key.thoidiem]
)).rows[0] || null;

const findDtqItem = async (key, client = db) => (await client.query(
  `SELECT dtv_ma, dtq_ma, kgpvkdl_ma,
          to_char(ctlt_dtq_thoidiemdukien AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS thoidiem
   FROM chitietlichtrinh_dtq
   WHERE lt_ma = $1 AND dtq_ma = $2 AND dtv_ma = $3 AND kgpvkdl_ma = $4
     AND ctlt_dtq_thoidiemdukien = $5::timestamptz
   LIMIT 1`,
  [key.lt_ma, key.ma, key.dtv_ma, key.kgpvkdl_ma, key.thoidiem]
)).rows[0] || null;

const insertDichVu = (data, client = db) => client.query(
  `INSERT INTO chitietlichtrinh_dvkdl
     (ctlt_dvkdl_soluong, ctlt_dvkdl_dongia, ctlt_dvkdl_ghichu, ctlt_dvkdl_thanhtien,
      ctlt_dvkdl_tongtienchieckhau, ctlt_dvkdl_thoidiemdukien,
      dtv_ma, dvkdl_ma, lt_ma, kgpvkdl_ma)
   VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
  [data.soluong, data.dongia, data.ghichu, data.thanhtien, data.tongtienchieckhau,
    data.thoidiemdukien, data.dtv_ma, data.ma, data.lt_ma, data.kgpvkdl_ma]
);

const insertDtq = (data, client = db) => client.query(
  `INSERT INTO chitietlichtrinh_dtq
     (ctlt_dtq_soluong, ctlt_dtq_dongia, ctlt_dtq_ghichu, ctlt_dtq_thanhtien,
      ctlt_dtq_tongtienchieckhau, ctlt_dtq_thoidiemdukien,
      dtv_ma, dtq_ma, lt_ma, kgpvkdl_ma)
   VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
  [data.soluong, data.dongia, data.ghichu, data.thanhtien, data.tongtienchieckhau,
    data.thoidiemdukien, data.dtv_ma, data.ma, data.lt_ma, data.kgpvkdl_ma]
);

const removeDichVu = (key, client = db) => client.query(
  `DELETE FROM chitietlichtrinh_dvkdl
   WHERE lt_ma = $1 AND dvkdl_ma = $2 AND dtv_ma = $3 AND kgpvkdl_ma = $4
     AND ctlt_dvkdl_thoidiemdukien = $5::timestamptz`,
  [key.lt_ma, key.ma, key.dtv_ma, key.kgpvkdl_ma, key.thoidiem]
);

const removeDtq = (key, client = db) => client.query(
  `DELETE FROM chitietlichtrinh_dtq
   WHERE lt_ma = $1 AND dtq_ma = $2 AND dtv_ma = $3 AND kgpvkdl_ma = $4
     AND ctlt_dtq_thoidiemdukien = $5::timestamptz`,
  [key.lt_ma, key.ma, key.dtv_ma, key.kgpvkdl_ma, key.thoidiem]
);

module.exports = {
  listDichVuByLts,
  listDtqByLts,
  findDichVuItem,
  findDtqItem,
  insertDichVu,
  insertDtq,
  removeDichVu,
  removeDtq,
};
