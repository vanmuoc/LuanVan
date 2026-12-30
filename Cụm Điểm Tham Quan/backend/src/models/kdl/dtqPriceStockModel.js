const db = require('../../config/db');
const dtqAutoStock = require('../common/dtqAutoStockModel');

const rows = async (sql, params, client = db) => (await client.query(sql, params)).rows;
const one = async (sql, params, client = db) => (await rows(sql, params, client))[0] || null;

// ===== Hình ảnh / video của điểm tham quan =====
const listAnh = (dtqMa, client = db) =>
  rows(
    `SELECT hadtq_ma, hadtq_link, hadtq_sothutu, hadtq_mota
     FROM hinhanhdtq WHERE dtq_ma = $1
     ORDER BY hadtq_sothutu ASC, hadtq_ma ASC LIMIT 100`,
    [dtqMa],
    client
  );

const insertAnh = (ma, dtqMa, data, client = db) =>
  one(
    `INSERT INTO hinhanhdtq (hadtq_ma, hadtq_link, hadtq_sothutu, hadtq_mota, dtq_ma)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING hadtq_ma, hadtq_link, hadtq_sothutu, hadtq_mota`,
    [ma, data.link, data.thutu, data.mota, dtqMa],
    client
  );

const deleteAnh = (ma, dtqMa, client = db) =>
  one(`DELETE FROM hinhanhdtq WHERE hadtq_ma = $1 AND dtq_ma = $2 RETURNING hadtq_link`, [ma, dtqMa], client);

const listVideo = (dtqMa, client = db) =>
  rows(
    `SELECT vdtq_ma, vdtq_ten, vdtq_link, vdtq_thutu
     FROM videodtq WHERE dtq_ma = $1
     ORDER BY vdtq_thutu ASC, vdtq_ma ASC LIMIT 50`,
    [dtqMa],
    client
  );

const insertVideo = (ma, dtqMa, data, client = db) =>
  one(
    `INSERT INTO videodtq (vdtq_ma, vdtq_ten, vdtq_link, vdtq_thutu, dtq_ma)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING vdtq_ma, vdtq_ten, vdtq_link, vdtq_thutu`,
    [ma, data.ten, data.link, data.thutu, dtqMa],
    client
  );

const deleteVideo = (ma, dtqMa, client = db) =>
  one(`DELETE FROM videodtq WHERE vdtq_ma = $1 AND dtq_ma = $2 RETURNING vdtq_link`, [ma, dtqMa], client);

// ===== Bảng giá hiệu lực mới nhất theo (đối tượng vé, khung giờ) =====
const listGiaMoiNhat = (dtqMa, client = db) =>
  rows(
    `SELECT DISTINCT ON (g.dtv_ma, g.kgpvkdl_ma)
            g.dtv_ma, d.dtv_ten, g.kgpvkdl_ma, k.kgpvkdl_ten, g.gtq_gia, g.gtq_thoidiem
     FROM giathamquan g
     JOIN doi_tuong_ve d ON d.dtv_ma = g.dtv_ma
     JOIN khunggiophucvu k ON k.kgpvkdl_ma = g.kgpvkdl_ma
     WHERE g.dtq_ma = $1
     ORDER BY g.dtv_ma, g.kgpvkdl_ma, g.gtq_thoidiem DESC`,
    [dtqMa],
    client
  );

const insertGia = async (dtqMa, dtvMa, kgMa, gia, client = db) => {
  const row = await one(
    `INSERT INTO giathamquan (gtq_thoidiem, gtq_gia, dtq_ma, dtv_ma, kgpvkdl_ma)
     VALUES (NOW(), $4, $1, $2, $3)
     RETURNING dtq_ma, dtv_ma, kgpvkdl_ma, gtq_gia, gtq_thoidiem`,
    [dtqMa, dtvMa, kgMa, gia],
    client
  );
  await dtqAutoStock.seedPairWindow(dtqMa, dtvMa, kgMa, 90, client);
  return row;
};

const existsKhungGioOfProduct = async (dtqMa, kgMa, client = db) => {
  const row = await one(
    `SELECT 1 AS ok FROM khunggiophucvu WHERE dtq_ma = $1 AND kgpvkdl_ma = $2 LIMIT 1`,
    [dtqMa, kgMa],
    client
  );
  return Boolean(row);
};

// ===== Tồn vé theo ngày =====
const listTon = async (dtqMa, tuNgay, denNgay, client = db) => {
  await dtqAutoStock.ensureRange(dtqMa, tuNgay, denNgay, client);
  return rows(
    `SELECT t.dtv_ma, d.dtv_ten, t.kgpvkdl_ma, k.kgpvkdl_ten,
            t.dtqton_ngay, t.dtqton_soluongton, t.dtqton_sovetoida
     FROM dtq_tonngay t
     JOIN doi_tuong_ve d ON d.dtv_ma = t.dtv_ma
     JOIN khunggiophucvu k ON k.kgpvkdl_ma = t.kgpvkdl_ma
     WHERE t.dtq_ma = $1 AND t.dtqton_ngay BETWEEN $2::date AND $3::date
     ORDER BY t.dtqton_ngay ASC, d.dtv_ten ASC
     LIMIT 3000`,
    [dtqMa, tuNgay, denNgay],
    client
  );
};

const upsertTonRange = async (dtqMa, dtvMa, kgMa, dates, soluongton, sovetoida, client = db) => {
  const minRow = await one(
    `SELECT MIN(dtqton_sovetoida) AS min_max FROM dtq_tonngay
     WHERE dtq_ma = $1 AND dtv_ma = $2 AND kgpvkdl_ma = $3 AND dtqton_ngay = ANY($4::date[])`,
    [dtqMa, dtvMa, kgMa, dates],
    client
  );
  if (minRow?.min_max !== null && minRow?.min_max !== undefined && Number(soluongton) > Number(minRow.min_max)) {
    return { exceededSnapshotMax: Number(minRow.min_max) };
  }
  await rows(
    `INSERT INTO dtq_tonngay (dtqton_ngay, dtqton_sovetoida, dtqton_soluongton, dtq_ma, dtv_ma, kgpvkdl_ma)
     SELECT d, $6, $5, $1, $2, $3 FROM unnest($4::date[]) AS d ON CONFLICT DO NOTHING`,
    [dtqMa, dtvMa, kgMa, dates, soluongton, sovetoida],
    client
  );
  return rows(
    `UPDATE dtq_tonngay SET dtqton_soluongton = $5
     WHERE dtq_ma = $1 AND dtv_ma = $2 AND kgpvkdl_ma = $3 AND dtqton_ngay = ANY($4::date[])
     RETURNING dtqton_ngay`,
    [dtqMa, dtvMa, kgMa, dates, soluongton],
    client
  );
};

module.exports = {
  listAnh, insertAnh, deleteAnh, listVideo, insertVideo, deleteVideo,
  listGiaMoiNhat, insertGia, existsKhungGioOfProduct, listTon, upsertTonRange,
};
