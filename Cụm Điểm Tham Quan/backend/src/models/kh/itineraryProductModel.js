const db = require('../../config/db');
const dvAutoStock = require('../common/dvAutoStockModel');
const dtqAutoStock = require('../common/dtqAutoStockModel');

const one = async (sql, params) => (await db.query(sql, params)).rows[0] || null;

const findDichVuContext = (ma) => one(
  `SELECT dv.dvkdl_ma, dv.dvkdl_ten, dv.ndv_ma, dm.kdl_ma, kdl.kdl_ten, t.ttduyet_ma
   FROM dichvu_kdl dv
   JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
   JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
   LEFT JOIN LATERAL (
     SELECT c.ttduyet_ma FROM chitiet_tt_duyet_dvkdl c
     WHERE c.dvkdl_ma = dv.dvkdl_ma
     ORDER BY c.ct_tt_duyet_dvkdl_thoidiem DESC LIMIT 1
   ) t ON TRUE
   WHERE dv.dvkdl_ma = $1 LIMIT 1`,
  [ma]
);

const findDtqContext = (ma) => one(
  `SELECT dtq.dtq_ma, dtq.dtq_ten, dtq.ndv_ma, dm.kdl_ma, kdl.kdl_ten, t.ttduyet_ma
   FROM diem_tham_quan dtq
   JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
   JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
   LEFT JOIN LATERAL (
     SELECT c.ttduyet_ma FROM chitiet_ttd_dtq c
     WHERE c.dtq_ma = dtq.dtq_ma
     ORDER BY c.ctd_dtq_thoidiem DESC LIMIT 1
   ) t ON TRUE
   WHERE dtq.dtq_ma = $1 LIMIT 1`,
  [ma]
);

const findDichVuRate = (ma, dtvMa, kgpMa, thoidiem) => one(
  `SELECT k.kgpvkdl_ma, k.kgpvkdl_ten, k.kgpvkdl_batdau, k.kgpvkdl_ketthuc,
          k.kgpvkdl_trangthai,
          (($4::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')::time
             BETWEEN k.kgpvkdl_batdau AND k.kgpvkdl_ketthuc) AS trong_ca,
          to_char($4::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS ngay,
          ($4::timestamptz > NOW()) AS trong_tuong_lai,
          g.gia, p.pcks_phantram
   FROM khunggio_dvkdl x
   JOIN khunggiophucvu k ON k.kgpvkdl_ma = x.kgpvkdl_ma
   LEFT JOIN LATERAL (
     SELECT gd.gdvkdl_gia AS gia FROM gia_dvkdl gd
     WHERE gd.dtv_ma = $2 AND gd.dvkdl_ma = x.dvkdl_ma AND gd.kgpvkdl_ma = x.kgpvkdl_ma
     ORDER BY gd.gdvkdl_thoidiem DESC LIMIT 1
   ) g ON TRUE
   LEFT JOIN LATERAL (
     SELECT pc.pcks_phantram FROM phichieckhausan pc
     WHERE pc.ndv_ma = (SELECT dv.ndv_ma FROM dichvu_kdl dv WHERE dv.dvkdl_ma = x.dvkdl_ma)
       AND pc.pcks_thoidiem <= NOW()
     ORDER BY pc.pcks_thoidiem DESC LIMIT 1
   ) p ON TRUE
   WHERE x.dvkdl_ma = $1 AND x.kgpvkdl_ma = $3
   LIMIT 1`,
  [ma, dtvMa, kgpMa, thoidiem]
);

const findDtqRate = (ma, dtvMa, kgpMa, thoidiem) => one(
  `SELECT k.kgpvkdl_ma, k.kgpvkdl_ten, k.kgpvkdl_batdau, k.kgpvkdl_ketthuc,
          k.kgpvkdl_trangthai,
          (($4::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')::time
             BETWEEN k.kgpvkdl_batdau AND k.kgpvkdl_ketthuc) AS trong_ca,
          to_char($4::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS ngay,
          ($4::timestamptz > NOW()) AS trong_tuong_lai,
          g.gia, p.pcks_phantram
   FROM khunggio_dtq x
   JOIN khunggiophucvu k ON k.kgpvkdl_ma = x.kgpvkdl_ma
   LEFT JOIN LATERAL (
     SELECT gd.gtq_gia AS gia FROM giathamquan gd
     WHERE gd.dtv_ma = $2 AND gd.dtq_ma = x.dtq_ma AND gd.kgpvkdl_ma = x.kgpvkdl_ma
     ORDER BY gd.gtq_thoidiem DESC LIMIT 1
   ) g ON TRUE
   LEFT JOIN LATERAL (
     SELECT pc.pcks_phantram FROM phichieckhausan pc
     WHERE pc.ndv_ma = (SELECT dtq.ndv_ma FROM diem_tham_quan dtq WHERE dtq.dtq_ma = x.dtq_ma)
       AND pc.pcks_thoidiem <= NOW()
     ORDER BY pc.pcks_thoidiem DESC LIMIT 1
   ) p ON TRUE
   WHERE x.dtq_ma = $1 AND x.kgpvkdl_ma = $3
   LIMIT 1`,
  [ma, dtvMa, kgpMa, thoidiem]
);

const findDichVuStock = (ma, dtvMa, kgpMa, ngay, client = db) => client
  .query(
    `SELECT dvkdlton_soluongton AS soluongton FROM dvkdl_tonngay
     WHERE dvkdl_ma = $1 AND dtv_ma = $2 AND kgpvkdl_ma = $3 AND dvkdlton_ngay = $4::date
     LIMIT 1`,
    [ma, dtvMa, kgpMa, ngay]
  )
  .then((r) => r.rows[0] || null);

const findDtqStock = (ma, dtvMa, kgpMa, ngay, client = db) => client
  .query(
    `SELECT dtqton_soluongton AS soluongton FROM dtq_tonngay
     WHERE dtq_ma = $1 AND dtv_ma = $2 AND kgpvkdl_ma = $3 AND dtqton_ngay = $4::date
     LIMIT 1`,
    [ma, dtvMa, kgpMa, ngay]
  )
  .then((r) => r.rows[0] || null);

const ensureDichVuStock = (ma, dtvMa, kgpMa, ngay, client = db) =>
  dvAutoStock.ensureSingle(ma, dtvMa, kgpMa, ngay, client);

const ensureDtqStock = (ma, dtvMa, kgpMa, ngay, client = db) =>
  dtqAutoStock.ensureSingle(ma, dtvMa, kgpMa, ngay, client);

module.exports = {
  findDichVuContext,
  findDtqContext,
  findDichVuRate,
  findDtqRate,
  findDichVuStock,
  findDtqStock,
  ensureDichVuStock,
  ensureDtqStock,
};
