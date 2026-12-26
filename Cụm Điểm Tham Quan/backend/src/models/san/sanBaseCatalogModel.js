const db = require('../../config/db');

async function rows(sql, params, client) {
  const res = await client.query(sql, params);
  return res.rows;
}

async function one(sql, params, client) {
  const list = await rows(sql, params, client);
  return list[0] || null;
}

async function run(sql, params, client) {
  const res = await client.query(sql, params);
  return res.rowCount;
}

// 4 danh mục gốc dùng chung khuôn CRUD; SQL viết tường minh để rào chắn NO-FAB
// vẫn đối chiếu đúng tên bảng / tên cột trong 001_init_schema.sql.
function buildCatalog(cfg) {
  return {
    list: (client = db) => rows(cfg.list, [], client),
    find: cfg.find ? (ma, client = db) => one(cfg.find, [ma], client) : undefined,
    byTen: (ten, excludeMa, client = db) => one(cfg.byTen, [ten, excludeMa || null], client),
    insert: (ma, data, client = db) => one(cfg.insert, [ma, ...cfg.params(data)], client),
    update: (ma, data, client = db) => one(cfg.update, [ma, ...cfg.params(data)], client),
    remove: (ma, client = db) => (cfg.removeReturns ? one(cfg.remove, [ma], client) : run(cfg.remove, [ma], client)),
  };
}

const DOI_TUONG_VE = buildCatalog({
  list: `SELECT dtv_ma, dtv_ten, dtv_mota FROM doi_tuong_ve ORDER BY dtv_ten ASC LIMIT 1000`,
  byTen: `SELECT dtv_ma, dtv_ten FROM doi_tuong_ve
          WHERE LOWER(dtv_ten) = LOWER($1) AND ($2::varchar IS NULL OR dtv_ma <> $2) LIMIT 1`,
  insert: `INSERT INTO doi_tuong_ve (dtv_ma, dtv_ten, dtv_mota) VALUES ($1, $2, $3)
           RETURNING dtv_ma, dtv_ten, dtv_mota`,
  update: `UPDATE doi_tuong_ve SET dtv_ten = $2, dtv_mota = $3 WHERE dtv_ma = $1
           RETURNING dtv_ma, dtv_ten, dtv_mota`,
  remove: `DELETE FROM doi_tuong_ve WHERE dtv_ma = $1`,
  params: (data) => [data.dtv_ten, data.dtv_mota],
});

const NGAN_HANG = buildCatalog({
  list: `SELECT nhg_ma, nhg_ten, nhg_logo, nhg_bin FROM nganhang ORDER BY nhg_ten ASC LIMIT 500`,
  find: `SELECT nhg_ma, nhg_ten, nhg_logo, nhg_bin FROM nganhang WHERE nhg_ma = $1 LIMIT 1`,
  byTen: `SELECT nhg_ma, nhg_ten FROM nganhang
          WHERE LOWER(nhg_ten) = LOWER($1) AND ($2::varchar IS NULL OR nhg_ma <> $2) LIMIT 1`,
  insert: `INSERT INTO nganhang (nhg_ma, nhg_ten, nhg_logo, nhg_bin) VALUES ($1, $2, $3, $4)
           RETURNING nhg_ma, nhg_ten, nhg_logo, nhg_bin`,
  update: `UPDATE nganhang SET nhg_ten = $2, nhg_logo = $3, nhg_bin = $4 WHERE nhg_ma = $1
           RETURNING nhg_ma, nhg_ten, nhg_logo, nhg_bin`,
  remove: `DELETE FROM nganhang WHERE nhg_ma = $1 RETURNING nhg_logo`,
  removeReturns: true,
  params: (data) => [data.nhg_ten, data.nhg_logo, data.nhg_bin],
});

const LOAI_DICH_VU = buildCatalog({
  list: `SELECT ldvkql_ma, ldvkql_ten, ldvkql_mota, ldvkql_icon, ldvkql_danhgia
         FROM loaidichvukdl ORDER BY ldvkql_ten ASC LIMIT 500`,
  find: `SELECT ldvkql_ma, ldvkql_ten, ldvkql_mota, ldvkql_icon, ldvkql_danhgia
         FROM loaidichvukdl WHERE ldvkql_ma = $1 LIMIT 1`,
  byTen: `SELECT ldvkql_ma, ldvkql_ten FROM loaidichvukdl
          WHERE LOWER(ldvkql_ten) = LOWER($1) AND ($2::varchar IS NULL OR ldvkql_ma <> $2) LIMIT 1`,
  insert: `INSERT INTO loaidichvukdl (ldvkql_ma, ldvkql_ten, ldvkql_mota, ldvkql_icon, ldvkql_danhgia)
           VALUES ($1, $2, $3, $4, 0)
           RETURNING ldvkql_ma, ldvkql_ten, ldvkql_mota, ldvkql_icon, ldvkql_danhgia`,
  update: `UPDATE loaidichvukdl SET ldvkql_ten = $2, ldvkql_mota = $3, ldvkql_icon = $4
           WHERE ldvkql_ma = $1
           RETURNING ldvkql_ma, ldvkql_ten, ldvkql_mota, ldvkql_icon, ldvkql_danhgia`,
  remove: `DELETE FROM loaidichvukdl WHERE ldvkql_ma = $1 RETURNING ldvkql_icon`,
  removeReturns: true,
  params: (data) => [data.ldvkql_ten, data.ldvkql_mota, data.ldvkql_icon],
});

const LOAI_DIEM_THAM_QUAN = buildCatalog({
  list: `SELECT ldtq_ma, ldtq_ten, ldtq_mota, ldtq_icon, ldtq_danhgia
         FROM loaidiemthamquan ORDER BY ldtq_ten ASC LIMIT 500`,
  find: `SELECT ldtq_ma, ldtq_ten, ldtq_mota, ldtq_icon, ldtq_danhgia
         FROM loaidiemthamquan WHERE ldtq_ma = $1 LIMIT 1`,
  byTen: `SELECT ldtq_ma, ldtq_ten FROM loaidiemthamquan
          WHERE LOWER(ldtq_ten) = LOWER($1) AND ($2::varchar IS NULL OR ldtq_ma <> $2) LIMIT 1`,
  insert: `INSERT INTO loaidiemthamquan (ldtq_ma, ldtq_ten, ldtq_mota, ldtq_icon, ldtq_danhgia)
           VALUES ($1, $2, $3, $4, 0)
           RETURNING ldtq_ma, ldtq_ten, ldtq_mota, ldtq_icon, ldtq_danhgia`,
  update: `UPDATE loaidiemthamquan SET ldtq_ten = $2, ldtq_mota = $3, ldtq_icon = $4
           WHERE ldtq_ma = $1
           RETURNING ldtq_ma, ldtq_ten, ldtq_mota, ldtq_icon, ldtq_danhgia`,
  remove: `DELETE FROM loaidiemthamquan WHERE ldtq_ma = $1 RETURNING ldtq_icon`,
  removeReturns: true,
  params: (data) => [data.ldtq_ten, data.ldtq_mota, data.ldtq_icon],
});

module.exports = {
  listDoiTuongVe: DOI_TUONG_VE.list,
  findDoiTuongVeByTen: DOI_TUONG_VE.byTen,
  insertDoiTuongVe: DOI_TUONG_VE.insert,
  updateDoiTuongVe: DOI_TUONG_VE.update,
  deleteDoiTuongVe: DOI_TUONG_VE.remove,
  listNganHang: NGAN_HANG.list,
  findNganHang: NGAN_HANG.find,
  findNganHangByTen: NGAN_HANG.byTen,
  insertNganHang: NGAN_HANG.insert,
  updateNganHang: NGAN_HANG.update,
  deleteNganHang: NGAN_HANG.remove,
  listLoaiDichVu: LOAI_DICH_VU.list,
  findLoaiDichVu: LOAI_DICH_VU.find,
  findLoaiDichVuByTen: LOAI_DICH_VU.byTen,
  insertLoaiDichVu: LOAI_DICH_VU.insert,
  updateLoaiDichVu: LOAI_DICH_VU.update,
  deleteLoaiDichVu: LOAI_DICH_VU.remove,
  listLoaiDiemThamQuan: LOAI_DIEM_THAM_QUAN.list,
  findLoaiDiemThamQuan: LOAI_DIEM_THAM_QUAN.find,
  findLoaiDiemThamQuanByTen: LOAI_DIEM_THAM_QUAN.byTen,
  insertLoaiDiemThamQuan: LOAI_DIEM_THAM_QUAN.insert,
  updateLoaiDiemThamQuan: LOAI_DIEM_THAM_QUAN.update,
  deleteLoaiDiemThamQuan: LOAI_DIEM_THAM_QUAN.remove,
};
