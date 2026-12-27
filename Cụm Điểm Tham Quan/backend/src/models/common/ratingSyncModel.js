const db = require('../../config/db');

/**
 * [docs/03 §4.1] Union điểm sao của CẢ 3 bảng đánh giá thuộc 1 KDL:
 * phục vụ KDL + dịch vụ (dichvu_kdl → danhmucdv_kdl) + điểm tham quan (diem_tham_quan → danhmucdiemthamquan).
 */
const KDL_RATINGS = `SELECT pv.dgpgkdl_sao AS sao FROM danhgiaphucvukdl pv WHERE pv.kdl_ma = $1
  UNION ALL
  SELECT dg.dgdvkdl_sao FROM danhgiakdl dg
    JOIN dichvu_kdl dv ON dv.dvkdl_ma = dg.dvkdl_ma
    JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
   WHERE dm.kdl_ma = $1
  UNION ALL
  SELECT dg.dgdtq_sao FROM danhgiadiemthamquan dg
    JOIN diem_tham_quan dtq ON dtq.dtq_ma = dg.dtq_ma
    JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
   WHERE dm.kdl_ma = $1`;

const syncKdlRating = (kdlMa, client = db) => client.query(
  `UPDATE khudulich SET kdl_danhgia = COALESCE((
     SELECT ROUND(AVG(r.sao)::numeric, 2) FROM (${KDL_RATINGS}) r), 0.00)
   WHERE kdl_ma = $1`, [kdlMa]
);

const syncDvCategoryRating = (dvMa, client = db) => client.query(
  `UPDATE loaidichvukdl SET ldvkql_danhgia = COALESCE((
     SELECT ROUND(AVG(dg.dgdvkdl_sao)::numeric, 2)
     FROM danhgiakdl dg
     JOIN dichvu_kdl dv ON dv.dvkdl_ma = dg.dvkdl_ma
     WHERE dv.ldvkql_ma = loaidichvukdl.ldvkql_ma), 0.00)
   WHERE ldvkql_ma = (SELECT ldvkql_ma FROM dichvu_kdl WHERE dvkdl_ma = $1)`, [dvMa]
);

const syncDtqCategoryRating = (dtqMa, client = db) => client.query(
  `UPDATE loaidiemthamquan SET ldtq_danhgia = COALESCE((
     SELECT ROUND(AVG(dg.dgdtq_sao)::numeric, 2)
     FROM danhgiadiemthamquan dg
     JOIN diem_tham_quan dtq ON dtq.dtq_ma = dg.dtq_ma
     WHERE dtq.ldtq_ma = loaidiemthamquan.ldtq_ma), 0.00)
   WHERE ldtq_ma = (SELECT ldtq_ma FROM diem_tham_quan WHERE dtq_ma = $1)`, [dtqMa]
);

const total = async (sql, params, client) => {
  const { rows } = await client.query(sql, params);
  return Number(rows[0]?.total || 0);
};

const countKdlLow = (kdlMa, client = db) =>
  total(`SELECT COUNT(*)::int AS total FROM (${KDL_RATINGS}) r WHERE r.sao <= 2`, [kdlMa], client);

const countDvLow = (dvMa, client = db) => total(
  `SELECT COUNT(*)::int AS total FROM danhgiakdl WHERE dvkdl_ma = $1 AND dgdvkdl_sao <= 2`, [dvMa], client
);

const countDtqLow = (dtqMa, client = db) => total(
  `SELECT COUNT(*)::int AS total FROM danhgiadiemthamquan WHERE dtq_ma = $1 AND dgdtq_sao <= 2`, [dtqMa], client
);

module.exports = {
  KDL_RATINGS,
  syncKdlRating, syncDvCategoryRating, syncDtqCategoryRating,
  countKdlLow, countDvLow, countDtqLow,
};
