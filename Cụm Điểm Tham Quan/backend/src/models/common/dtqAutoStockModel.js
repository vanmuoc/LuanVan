const db = require('../../config/db');

const run = async (sql, params, client = db) => (await client.query(sql, params)).rowCount;
const one = async (sql, params, client = db) => (await client.query(sql, params)).rows[0] || null;

const updateMaxColumn = (dtqMa, sovetoida, client = db) => one(
  `UPDATE diem_tham_quan
   SET dtq_sovetoidatrongngay = $2
   WHERE dtq_ma = $1
   RETURNING dtq_ma, dtq_sovetoidatrongngay`,
  [dtqMa, sovetoida], client
);

const resetFutureStockToMax = (dtqMa, sovetoida, client = db) => run(
  `UPDATE dtq_tonngay t
   SET dtqton_sovetoida = $2,
       dtqton_soluongton = $2
   FROM khunggiophucvu k
   WHERE t.dtq_ma = $1
     AND k.kgpvkdl_ma = t.kgpvkdl_ma
     AND (
       t.dtqton_ngay > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
       OR (
         t.dtqton_ngay = (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
         AND k.kgpvkdl_ketthuc > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::time
       )
     )`,
  [dtqMa, sovetoida], client
);

const seedPairWindow = (dtqMa, dtvMa, kgMa, days = 90, client = db) => run(
  `INSERT INTO dtq_tonngay (
     dtqton_ngay, dtqton_sovetoida, dtqton_soluongton,
     dtq_ma, dtv_ma, kgpvkdl_ma
   )
   SELECT ngay::date, dtq.dtq_sovetoidatrongngay, dtq.dtq_sovetoidatrongngay,
          dtq.dtq_ma, dtv.dtv_ma, k.kgpvkdl_ma
   FROM diem_tham_quan dtq
   JOIN khunggio_dtq kg ON kg.dtq_ma = dtq.dtq_ma AND kg.kgpvkdl_ma = $3
   JOIN khunggiophucvu k ON k.kgpvkdl_ma = kg.kgpvkdl_ma
   JOIN doi_tuong_ve dtv ON dtv.dtv_ma = $2
   CROSS JOIN generate_series(
     (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,
     (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + ($4::int - 1),
     INTERVAL '1 day'
   ) AS ngay
   WHERE dtq.dtq_ma = $1
     AND k.kgpvkdl_trangthai = TRUE
     AND (
       ngay::date > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
       OR k.kgpvkdl_ketthuc > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::time
     )
   ON CONFLICT (dtq_ma, dtv_ma, kgpvkdl_ma, dtqton_ngay) DO NOTHING`,
  [dtqMa, dtvMa, kgMa, days], client
);

const seedShiftsWindow = (dtqMa, days = 90, client = db) => run(
  `INSERT INTO dtq_tonngay (
     dtqton_ngay, dtqton_sovetoida, dtqton_soluongton,
     dtq_ma, dtv_ma, kgpvkdl_ma
   )
   SELECT ngay::date, dtq.dtq_sovetoidatrongngay, dtq.dtq_sovetoidatrongngay,
          dtq.dtq_ma, dtv.dtv_ma, k.kgpvkdl_ma
   FROM diem_tham_quan dtq
   JOIN khunggio_dtq kg ON kg.dtq_ma = dtq.dtq_ma
   JOIN khunggiophucvu k ON k.kgpvkdl_ma = kg.kgpvkdl_ma
   JOIN (
     SELECT DISTINCT g.dtv_ma FROM giathamquan g WHERE g.dtq_ma = $1
     UNION
     SELECT DISTINCT t0.dtv_ma FROM dtq_tonngay t0 WHERE t0.dtq_ma = $1
   ) src ON TRUE
   JOIN doi_tuong_ve dtv ON dtv.dtv_ma = src.dtv_ma
   CROSS JOIN generate_series(
     (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,
     (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + ($2::int - 1),
     INTERVAL '1 day'
   ) AS ngay
   WHERE dtq.dtq_ma = $1
     AND k.kgpvkdl_trangthai = TRUE
     AND (
       ngay::date > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
       OR k.kgpvkdl_ketthuc > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::time
     )
   ON CONFLICT (dtq_ma, dtv_ma, kgpvkdl_ma, dtqton_ngay) DO NOTHING`,
  [dtqMa, days], client
);

const ensureRange = (dtqMa, tuNgay, denNgay, client = db) => run(
  `INSERT INTO dtq_tonngay (
     dtqton_ngay, dtqton_sovetoida, dtqton_soluongton,
     dtq_ma, dtv_ma, kgpvkdl_ma
   )
   SELECT ngay::date, dtq.dtq_sovetoidatrongngay, dtq.dtq_sovetoidatrongngay,
          dtq.dtq_ma, dtv.dtv_ma, k.kgpvkdl_ma
   FROM diem_tham_quan dtq
   JOIN khunggio_dtq kg ON kg.dtq_ma = dtq.dtq_ma
   JOIN khunggiophucvu k ON k.kgpvkdl_ma = kg.kgpvkdl_ma
   JOIN (
     SELECT DISTINCT g.dtv_ma, g.kgpvkdl_ma FROM giathamquan g WHERE g.dtq_ma = $1
   ) priced ON priced.kgpvkdl_ma = kg.kgpvkdl_ma
   JOIN doi_tuong_ve dtv ON dtv.dtv_ma = priced.dtv_ma
   CROSS JOIN generate_series(
     GREATEST($2::date, (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date),
     $3::date,
     INTERVAL '1 day'
   ) AS ngay
   WHERE dtq.dtq_ma = $1
     AND k.kgpvkdl_trangthai = TRUE
     AND (
       ngay::date > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
       OR k.kgpvkdl_ketthuc > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::time
     )
   ON CONFLICT (dtq_ma, dtv_ma, kgpvkdl_ma, dtqton_ngay) DO NOTHING`,
  [dtqMa, tuNgay, denNgay], client
);

const ensureSingle = (dtqMa, dtvMa, kgMa, ngay, client = db) => run(
  `INSERT INTO dtq_tonngay (
     dtqton_ngay, dtqton_sovetoida, dtqton_soluongton,
     dtq_ma, dtv_ma, kgpvkdl_ma
   )
   SELECT $4::date, dtq.dtq_sovetoidatrongngay, dtq.dtq_sovetoidatrongngay,
          dtq.dtq_ma, dtv.dtv_ma, k.kgpvkdl_ma
   FROM diem_tham_quan dtq
   JOIN khunggio_dtq kg ON kg.dtq_ma = dtq.dtq_ma AND kg.kgpvkdl_ma = $3
   JOIN khunggiophucvu k ON k.kgpvkdl_ma = kg.kgpvkdl_ma
   JOIN doi_tuong_ve dtv ON dtv.dtv_ma = $2
   WHERE dtq.dtq_ma = $1 AND k.kgpvkdl_trangthai = TRUE
     AND EXISTS (SELECT 1 FROM giathamquan g WHERE g.dtq_ma = dtq.dtq_ma AND g.dtv_ma = $2 AND g.kgpvkdl_ma = $3)
     AND ($4::date > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
       OR ($4::date = (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND k.kgpvkdl_ketthuc > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::time))
   ON CONFLICT (dtq_ma, dtv_ma, kgpvkdl_ma, dtqton_ngay) DO NOTHING`,
  [dtqMa, dtvMa, kgMa, ngay], client
);

module.exports = { updateMaxColumn, resetFutureStockToMax, seedPairWindow, seedShiftsWindow, ensureRange, ensureSingle };
