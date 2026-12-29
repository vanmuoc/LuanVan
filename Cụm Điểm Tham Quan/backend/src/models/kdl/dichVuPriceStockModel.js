const db = require('../../config/db');
const dvAutoStock = require('../common/dvAutoStockModel');

const rows = async (sql, params, client = db) => (await client.query(sql, params)).rows;
const one = async (sql, params, client = db) => (await rows(sql, params, client))[0] || null;
const run = async (sql, params, client = db) => (await client.query(sql, params)).rowCount;

// ===== Hình ảnh / video của dịch vụ =====
const listAnh = (dvkdlMa, client = db) =>
  rows(
    `SELECT hadvkdl_ma, hadvkdl_link, hadvkdl_thutu, hadvkdl_mota
     FROM hinhanhdvkdl WHERE dvkdl_ma = $1
     ORDER BY hadvkdl_thutu ASC, hadvkdl_ma ASC LIMIT 100`,
    [dvkdlMa],
    client
  );

const insertAnh = (ma, dvkdlMa, data, client = db) =>
  one(
    `INSERT INTO hinhanhdvkdl (hadvkdl_ma, hadvkdl_link, hadvkdl_thutu, hadvkdl_mota, dvkdl_ma)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING hadvkdl_ma, hadvkdl_link, hadvkdl_thutu, hadvkdl_mota`,
    [ma, data.link, data.thutu, data.mota, dvkdlMa],
    client
  );

const deleteAnh = (ma, dvkdlMa, client = db) =>
  one(`DELETE FROM hinhanhdvkdl WHERE hadvkdl_ma = $1 AND dvkdl_ma = $2 RETURNING hadvkdl_link`, [ma, dvkdlMa], client);

const listVideo = (dvkdlMa, client = db) =>
  rows(
    `SELECT vdvkdl_ma, vdvkdl_ten, vdvkdl_link, vdvkdl_thuthu
     FROM videodvkdl WHERE dvkdl_ma = $1
     ORDER BY vdvkdl_thuthu ASC, vdvkdl_ma ASC LIMIT 50`,
    [dvkdlMa],
    client
  );

const insertVideo = (ma, dvkdlMa, data, client = db) =>
  one(
    `INSERT INTO videodvkdl (vdvkdl_ma, vdvkdl_ten, vdvkdl_link, vdvkdl_thuthu, dvkdl_ma)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING vdvkdl_ma, vdvkdl_ten, vdvkdl_link, vdvkdl_thuthu`,
    [ma, data.ten, data.link, data.thutu, dvkdlMa],
    client
  );

const deleteVideo = (ma, dvkdlMa, client = db) =>
  one(`DELETE FROM videodvkdl WHERE vdvkdl_ma = $1 AND dvkdl_ma = $2 RETURNING vdvkdl_link`, [ma, dvkdlMa], client);

// ===== Bảng giá hiệu lực mới nhất theo (đối tượng vé, khung giờ) =====
const listGiaMoiNhat = (dvkdlMa, client = db) =>
  rows(
    `SELECT DISTINCT ON (g.dtv_ma, g.kgpvkdl_ma)
            g.dtv_ma, d.dtv_ten, g.kgpvkdl_ma, k.kgpvkdl_ten, g.gdvkdl_gia, g.gdvkdl_thoidiem
     FROM gia_dvkdl g
     JOIN doi_tuong_ve d ON d.dtv_ma = g.dtv_ma
     JOIN khunggiophucvu k ON k.kgpvkdl_ma = g.kgpvkdl_ma
     WHERE g.dvkdl_ma = $1
     ORDER BY g.dtv_ma, g.kgpvkdl_ma, g.gdvkdl_thoidiem DESC`,
    [dvkdlMa],
    client
  );

const insertGia = async (dvkdlMa, dtvMa, kgMa, gia, client = db) => {
  const row = await one(
    `INSERT INTO gia_dvkdl (gdvkdl_thoidiem, gdvkdl_gia, dtv_ma, dvkdl_ma, kgpvkdl_ma)
     VALUES (NOW(), $4, $1, $2, $3)
     RETURNING dtv_ma, dvkdl_ma, kgpvkdl_ma, gdvkdl_gia, gdvkdl_thoidiem`,
    [dtvMa, dvkdlMa, kgMa, gia],
    client
  );
  await dvAutoStock.seedPairWindow(dvkdlMa, dtvMa, kgMa, 90, client);
  return row;
};

const existsKhungGioOfProduct = async (dvkdlMa, kgMa, client = db) => {
  const row = await one(
    `SELECT 1 AS ok FROM khunggio_dvkdl WHERE dvkdl_ma = $1 AND kgpvkdl_ma = $2 LIMIT 1`,
    [dvkdlMa, kgMa],
    client
  );
  return Boolean(row);
};

// ===== Tồn vé theo ngày =====
const listTon = async (dvkdlMa, tuNgay, denNgay, client = db) => {
  await dvAutoStock.ensureRange(dvkdlMa, tuNgay, denNgay, client);
  return rows(
    `SELECT t.dtv_ma, d.dtv_ten, t.kgpvkdl_ma, k.kgpvkdl_ten,
            t.dvkdlton_ngay, t.dvkdlton_soluongton, t.dvkdlton_sovetoidatrongngay
     FROM dvkdl_tonngay t
     JOIN doi_tuong_ve d ON d.dtv_ma = t.dtv_ma
     JOIN khunggiophucvu k ON k.kgpvkdl_ma = t.kgpvkdl_ma
     WHERE t.dvkdl_ma = $1 AND t.dvkdlton_ngay BETWEEN $2::date AND $3::date
     ORDER BY t.dvkdlton_ngay ASC, d.dtv_ten ASC
     LIMIT 3000`,
    [dvkdlMa, tuNgay, denNgay],
    client
  );
};

const upsertTonRange = async (dvkdlMa, dtvMa, kgMa, dates, soluongton, sovetoida, client = db) => {
  const minRow = await one(
    `SELECT MIN(dvkdlton_sovetoidatrongngay) AS min_max FROM dvkdl_tonngay
     WHERE dtv_ma = $1 AND dvkdl_ma = $2 AND kgpvkdl_ma = $3 AND dvkdlton_ngay = ANY($4::date[])`,
    [dtvMa, dvkdlMa, kgMa, dates],
    client
  );
  if (minRow?.min_max !== null && minRow?.min_max !== undefined && Number(soluongton) > Number(minRow.min_max)) {
    return { exceededSnapshotMax: Number(minRow.min_max) };
  }
  await rows(
    `INSERT INTO dvkdl_tonngay (dvkdlton_ngay, dvkdlton_soluongton, dvkdlton_sovetoidatrongngay, dtv_ma, dvkdl_ma, kgpvkdl_ma)
     SELECT d, $5, $6, $1, $2, $3 FROM unnest($4::date[]) AS d ON CONFLICT DO NOTHING`,
    [dtvMa, dvkdlMa, kgMa, dates, soluongton, sovetoida],
    client
  );
  return rows(
    `UPDATE dvkdl_tonngay SET dvkdlton_soluongton = $5
     WHERE dtv_ma = $1 AND dvkdl_ma = $2 AND kgpvkdl_ma = $3 AND dvkdlton_ngay = ANY($4::date[])
     RETURNING dvkdlton_ngay`,
    [dtvMa, dvkdlMa, kgMa, dates, soluongton],
    client
  );
};

module.exports = {
  listAnh, insertAnh, deleteAnh, listVideo, insertVideo, deleteVideo,
  listGiaMoiNhat, insertGia, existsKhungGioOfProduct, listTon, upsertTonRange,
};
