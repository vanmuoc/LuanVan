const db = require('../../config/db');

const run = async (sql, params, client = db) => (await client.query(sql, params)).rowCount;
const one = async (sql, params, client = db) => (await client.query(sql, params)).rows[0] || null;

const updateMaxColumn = (dvkdlMa, sovetoida, client = db) => one(
  `UPDATE dichvu_kdl
   SET dvkdl_sovetoidatrongngay = $2
   WHERE dvkdl_ma = $1
   RETURNING dvkdl_ma, dvkdl_sovetoidatrongngay`,
  [dvkdlMa, sovetoida], client
);

const resetFutureStockToMax = (dvkdlMa, sovetoida, client = db) => run(
  `UPDATE dvkdl_tonngay t
   SET dvkdlton_sovetoidatrongngay = $2,
       dvkdlton_soluongton = $2
   FROM khunggiophucvu k
   WHERE t.dvkdl_ma = $1
     AND k.kgpvkdl_ma = t.kgpvkdl_ma
     AND (
       t.dvkdlton_ngay > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
       OR (
         t.dvkdlton_ngay = (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
         AND k.kgpvkdl_ketthuc > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::time
       )
     )`,
  [dvkdlMa, sovetoida], client
);

const seedPairWindow = (dvkdlMa, dtvMa, kgMa, days = 90, client = db) => run(
  `INSERT INTO dvkdl_tonngay (
     dvkdlton_ngay, dvkdlton_soluongton, dvkdlton_sovetoidatrongngay,
     dtv_ma, dvkdl_ma, kgpvkdl_ma
   )
   SELECT ngay::date, dv.dvkdl_sovetoidatrongngay, dv.dvkdl_sovetoidatrongngay,
          dtv.dtv_ma, dv.dvkdl_ma, k.kgpvkdl_ma
   FROM dichvu_kdl dv
   JOIN khunggio_dvkdl kg ON kg.dvkdl_ma = dv.dvkdl_ma AND kg.kgpvkdl_ma = $3
   JOIN khunggiophucvu k ON k.kgpvkdl_ma = kg.kgpvkdl_ma
   JOIN doi_tuong_ve dtv ON dtv.dtv_ma = $2
   CROSS JOIN generate_series(
     (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,
     (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + ($4::int - 1),
     INTERVAL '1 day'
   ) AS ngay
   WHERE dv.dvkdl_ma = $1
     AND k.kgpvkdl_trangthai = TRUE
     AND (
       ngay::date > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
       OR k.kgpvkdl_ketthuc > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::time
     )
   ON CONFLICT (dtv_ma, dvkdl_ma, kgpvkdl_ma, dvkdlton_ngay) DO NOTHING`,
  [dvkdlMa, dtvMa, kgMa, days], client
);

const seedShiftsWindow = (dvkdlMa, days = 90, client = db) => run(
  `INSERT INTO dvkdl_tonngay (
     dvkdlton_ngay, dvkdlton_soluongton, dvkdlton_sovetoidatrongngay,
     dtv_ma, dvkdl_ma, kgpvkdl_ma
   )
   SELECT ngay::date, dv.dvkdl_sovetoidatrongngay, dv.dvkdl_sovetoidatrongngay,
          dtv.dtv_ma, dv.dvkdl_ma, k.kgpvkdl_ma
   FROM dichvu_kdl dv
   JOIN khunggio_dvkdl kg ON kg.dvkdl_ma = dv.dvkdl_ma
   JOIN khunggiophucvu k ON k.kgpvkdl_ma = kg.kgpvkdl_ma
   JOIN (
     SELECT DISTINCT g.dtv_ma FROM gia_dvkdl g WHERE g.dvkdl_ma = $1
     UNION
     SELECT DISTINCT t0.dtv_ma FROM dvkdl_tonngay t0 WHERE t0.dvkdl_ma = $1
   ) src ON TRUE
   JOIN doi_tuong_ve dtv ON dtv.dtv_ma = src.dtv_ma
   CROSS JOIN generate_series(
     (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,
     (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + ($2::int - 1),
     INTERVAL '1 day'
   ) AS ngay
   WHERE dv.dvkdl_ma = $1
     AND k.kgpvkdl_trangthai = TRUE
     AND (
       ngay::date > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
       OR k.kgpvkdl_ketthuc > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::time
     )
   ON CONFLICT (dtv_ma, dvkdl_ma, kgpvkdl_ma, dvkdlton_ngay) DO NOTHING`,
  [dvkdlMa, days], client
);

const ensureRange = (dvkdlMa, tuNgay, denNgay, client = db) => run(
  `INSERT INTO dvkdl_tonngay (
     dvkdlton_ngay, dvkdlton_soluongton, dvkdlton_sovetoidatrongngay,
     dtv_ma, dvkdl_ma, kgpvkdl_ma
   )
   SELECT ngay::date, dv.dvkdl_sovetoidatrongngay, dv.dvkdl_sovetoidatrongngay,
          dtv.dtv_ma, dv.dvkdl_ma, k.kgpvkdl_ma
   FROM dichvu_kdl dv
   JOIN khunggio_dvkdl kg ON kg.dvkdl_ma = dv.dvkdl_ma
   JOIN khunggiophucvu k ON k.kgpvkdl_ma = kg.kgpvkdl_ma
   JOIN (
     SELECT DISTINCT g.dtv_ma, g.kgpvkdl_ma FROM gia_dvkdl g WHERE g.dvkdl_ma = $1
   ) priced ON priced.kgpvkdl_ma = kg.kgpvkdl_ma
   JOIN doi_tuong_ve dtv ON dtv.dtv_ma = priced.dtv_ma
   CROSS JOIN generate_series(
     GREATEST($2::date, (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date),
     $3::date,
     INTERVAL '1 day'
   ) AS ngay
   WHERE dv.dvkdl_ma = $1
     AND k.kgpvkdl_trangthai = TRUE
     AND (
       ngay::date > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
       OR k.kgpvkdl_ketthuc > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::time
     )
   ON CONFLICT (dtv_ma, dvkdl_ma, kgpvkdl_ma, dvkdlton_ngay) DO NOTHING`,
  [dvkdlMa, tuNgay, denNgay], client
);

const ensureSingle = (dvkdlMa, dtvMa, kgMa, ngay, client = db) => run(
  `INSERT INTO dvkdl_tonngay (
     dvkdlton_ngay, dvkdlton_soluongton, dvkdlton_sovetoidatrongngay,
     dtv_ma, dvkdl_ma, kgpvkdl_ma
   )
   SELECT $4::date, dv.dvkdl_sovetoidatrongngay, dv.dvkdl_sovetoidatrongngay,
          dtv.dtv_ma, dv.dvkdl_ma, k.kgpvkdl_ma
   FROM dichvu_kdl dv
   JOIN khunggio_dvkdl kg ON kg.dvkdl_ma = dv.dvkdl_ma AND kg.kgpvkdl_ma = $3
   JOIN khunggiophucvu k ON k.kgpvkdl_ma = kg.kgpvkdl_ma
   JOIN doi_tuong_ve dtv ON dtv.dtv_ma = $2
   WHERE dv.dvkdl_ma = $1 AND k.kgpvkdl_trangthai = TRUE
     AND EXISTS (SELECT 1 FROM gia_dvkdl g WHERE g.dvkdl_ma = dv.dvkdl_ma AND g.dtv_ma = $2 AND g.kgpvkdl_ma = $3)
     AND ($4::date > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
       OR ($4::date = (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND k.kgpvkdl_ketthuc > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::time))
   ON CONFLICT (dtv_ma, dvkdl_ma, kgpvkdl_ma, dvkdlton_ngay) DO NOTHING`,
  [dvkdlMa, dtvMa, kgMa, ngay], client
);

module.exports = { updateMaxColumn, resetFutureStockToMax, seedPairWindow, seedShiftsWindow, ensureRange, ensureSingle };
