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

// 3 bảng danh mục nội bộ của KDL dùng chung 1 khuôn CRUD nhưng SQL viết tường minh
// để rào chắn NO-FAB vẫn đối chiếu được đúng tên bảng / tên cột.
function buildCrud(cfg) {
  return {
    list: (kdlMa, client = db) => rows(cfg.list, [kdlMa], client),
    find: (ma, kdlMa, client = db) => one(cfg.find, [ma, kdlMa], client),
    byTen: (kdlMa, ten, excludeMa, client = db) =>
      one(cfg.byTen, [kdlMa, ten, excludeMa || null], client),
    insert: (ma, kdlMa, data, client = db) => one(cfg.insert, [ma, ...cfg.params(data), kdlMa], client),
    update: (ma, kdlMa, data, client = db) => one(cfg.update, [ma, kdlMa, ...cfg.params(data)], client),
    remove: (ma, kdlMa, client = db) => run(cfg.remove, [ma, kdlMa], client),
    countRefs: (ma, client = db) => one(cfg.countRefs, [ma], client),
  };
}

const KHU = buildCrud({
  list: `SELECT kdv_ma, kdv_ten, kdv_mota FROM khudichvu WHERE kdl_ma = $1 ORDER BY kdv_ten ASC LIMIT 500`,
  find: `SELECT kdv_ma, kdv_ten, kdv_mota FROM khudichvu WHERE kdv_ma = $1 AND kdl_ma = $2 LIMIT 1`,
  byTen: `SELECT kdv_ma, kdv_ten FROM khudichvu
          WHERE kdl_ma = $1 AND LOWER(kdv_ten) = LOWER($2) AND ($3::varchar IS NULL OR kdv_ma <> $3)
          LIMIT 1`,
  insert: `INSERT INTO khudichvu (kdv_ma, kdv_ten, kdv_mota, kdl_ma) VALUES ($1, $2, $3, $4)
           RETURNING kdv_ma, kdv_ten, kdv_mota`,
  update: `UPDATE khudichvu SET kdv_ten = $3, kdv_mota = $4
           WHERE kdv_ma = $1 AND kdl_ma = $2
           RETURNING kdv_ma, kdv_ten, kdv_mota`,
  remove: `DELETE FROM khudichvu WHERE kdv_ma = $1 AND kdl_ma = $2`,
  countRefs: `SELECT
       (SELECT COUNT(*)::int FROM diem_tham_quan WHERE kdv_ma = $1) AS so_dtq,
       (SELECT COUNT(*)::int FROM kdv_dichvu WHERE kdv_ma = $1) AS so_dv,
       (SELECT COUNT(*)::int FROM dichvu_kdl
          WHERE EXISTS (SELECT 1 FROM kdv_dichvu
                        WHERE kdv_dichvu.dvkdl_ma = dichvu_kdl.dvkdl_ma AND kdv_dichvu.kdv_ma = $1)
            AND (SELECT COUNT(*) FROM kdv_dichvu WHERE kdv_dichvu.dvkdl_ma = dichvu_kdl.dvkdl_ma) = 1
       ) AS so_dv_chi_con`,
  params: (data) => [data.kdv_ten, data.kdv_mota],
});

const DM_DV = buildCrud({
  list: `SELECT dmdvkdl_ma, dmdvkdl_ten, dmdvkdl_mota, dmdvkdl_icon
         FROM danhmucdv_kdl WHERE kdl_ma = $1 ORDER BY dmdvkdl_ten ASC LIMIT 500`,
  find: `SELECT dmdvkdl_ma, dmdvkdl_ten, dmdvkdl_mota, dmdvkdl_icon
         FROM danhmucdv_kdl WHERE dmdvkdl_ma = $1 AND kdl_ma = $2 LIMIT 1`,
  byTen: `SELECT dmdvkdl_ma, dmdvkdl_ten FROM danhmucdv_kdl
          WHERE kdl_ma = $1 AND LOWER(dmdvkdl_ten) = LOWER($2) AND ($3::varchar IS NULL OR dmdvkdl_ma <> $3)
          LIMIT 1`,
  insert: `INSERT INTO danhmucdv_kdl (dmdvkdl_ma, dmdvkdl_ten, dmdvkdl_mota, dmdvkdl_icon, kdl_ma)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING dmdvkdl_ma, dmdvkdl_ten, dmdvkdl_mota, dmdvkdl_icon`,
  update: `UPDATE danhmucdv_kdl SET dmdvkdl_ten = $3, dmdvkdl_mota = $4, dmdvkdl_icon = $5
           WHERE dmdvkdl_ma = $1 AND kdl_ma = $2
           RETURNING dmdvkdl_ma, dmdvkdl_ten, dmdvkdl_mota, dmdvkdl_icon`,
  remove: `DELETE FROM danhmucdv_kdl WHERE dmdvkdl_ma = $1 AND kdl_ma = $2`,
  countRefs: `SELECT (SELECT COUNT(*)::int FROM dichvu_kdl WHERE dmdvkdl_ma = $1) AS so_dv`,
  params: (data) => [data.dmdvkdl_ten, data.dmdvkdl_mota, data.dmdvkdl_icon],
});

const DM_DTQ = buildCrud({
  list: `SELECT dmdtq_ma, dmdtq_ten, dmdtq_mota, dmdtq_icon
         FROM danhmucdiemthamquan WHERE kdl_ma = $1 ORDER BY dmdtq_ten ASC LIMIT 500`,
  find: `SELECT dmdtq_ma, dmdtq_ten, dmdtq_mota, dmdtq_icon
         FROM danhmucdiemthamquan WHERE dmdtq_ma = $1 AND kdl_ma = $2 LIMIT 1`,
  byTen: `SELECT dmdtq_ma, dmdtq_ten FROM danhmucdiemthamquan
          WHERE kdl_ma = $1 AND LOWER(dmdtq_ten) = LOWER($2) AND ($3::varchar IS NULL OR dmdtq_ma <> $3)
          LIMIT 1`,
  insert: `INSERT INTO danhmucdiemthamquan (dmdtq_ma, dmdtq_ten, dmdtq_mota, dmdtq_icon, kdl_ma)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING dmdtq_ma, dmdtq_ten, dmdtq_mota, dmdtq_icon`,
  update: `UPDATE danhmucdiemthamquan SET dmdtq_ten = $3, dmdtq_mota = $4, dmdtq_icon = $5
           WHERE dmdtq_ma = $1 AND kdl_ma = $2
           RETURNING dmdtq_ma, dmdtq_ten, dmdtq_mota, dmdtq_icon`,
  remove: `DELETE FROM danhmucdiemthamquan WHERE dmdtq_ma = $1 AND kdl_ma = $2`,
  countRefs: `SELECT (SELECT COUNT(*)::int FROM diem_tham_quan WHERE dmdtq_ma = $1) AS so_dtq`,
  params: (data) => [data.dmdtq_ten, data.dmdtq_mota, data.dmdtq_icon],
});

const findKdlProfile = (kdlMa, client = db) =>
  one(`SELECT kdl_ma, kdl_ten, kdl_email FROM khudulich WHERE kdl_ma = $1 LIMIT 1`, [kdlMa], client);

module.exports = {
  listKhuDichVu: KHU.list,
  findKhuDichVu: KHU.find,
  findKhuDichVuByTen: KHU.byTen,
  insertKhuDichVu: KHU.insert,
  updateKhuDichVu: KHU.update,
  deleteKhuDichVu: KHU.remove,
  countKhuDichVuRefs: KHU.countRefs,
  listDanhMucDv: DM_DV.list,
  findDanhMucDv: DM_DV.find,
  findDanhMucDvByTen: DM_DV.byTen,
  insertDanhMucDv: DM_DV.insert,
  updateDanhMucDv: DM_DV.update,
  deleteDanhMucDv: DM_DV.remove,
  countDanhMucDvRefs: DM_DV.countRefs,
  listDanhMucDtq: DM_DTQ.list,
  findDanhMucDtq: DM_DTQ.find,
  findDanhMucDtqByTen: DM_DTQ.byTen,
  insertDanhMucDtq: DM_DTQ.insert,
  updateDanhMucDtq: DM_DTQ.update,
  deleteDanhMucDtq: DM_DTQ.remove,
  countDanhMucDtqRefs: DM_DTQ.countRefs,
  findKdlProfile,
};
