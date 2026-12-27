const db = require('../../config/db');
const { KDL_RATINGS } = require('./ratingSyncModel');

const rows = async (sql, params, client = db) => (await client.query(sql, params)).rows;
const one = async (sql, params, client = db) => (await rows(sql, params, client))[0] || null;

// [KDL-15] Gộp 3 bảng đánh giá của đúng KDL (kèm tên khách để hiển thị có che tên)
const KDL_REVIEWS = `SELECT 'phuc-vu'::text AS loai, pv.kdl_ma AS doi_tuong_ma, kdl.kdl_ten AS doi_tuong_ten,
    pv.dgpgkdl_sao AS sao, pv.dgpgkdl_noidung AS noidung, pv.dgpgkdl_hinhanh AS hinhanh,
    pv.dgpgkdl_video AS video, pv.dgpgkdl_thoidiem AS thoidiem,
    pv.dgpgkdl_noidungphanhoi AS noidungphanhoi, pv.dgpgkdl_thoidiemphanhoi AS thoidiemphanhoi,
    pv.hd_kdl_ma AS hd_kdl_ma, kh.kh_ten AS kh_ten
  FROM danhgiaphucvukdl pv
  JOIN khudulich kdl ON kdl.kdl_ma = pv.kdl_ma
  JOIN hoadonkhudulich hd ON hd.hd_kdl_ma = pv.hd_kdl_ma
  JOIN khachhang kh ON kh.kh_ma = hd.kh_ma
  WHERE pv.kdl_ma = $1
  UNION ALL
  SELECT 'dich-vu'::text, dv.dvkdl_ma, dv.dvkdl_ten,
    dg.dgdvkdl_sao, dg.dgdvkdl_noidung, dg.dgdvkdl_hinhanh, dg.dgdvkdl_video, dg.dgdvkdl_thoidiem,
    dg.dgdvkdl_noidungphanhoi, dg.dgdvkdl_thoidiemphanhoi, dg.hd_kdl_ma, kh.kh_ten
  FROM danhgiakdl dg
  JOIN dichvu_kdl dv ON dv.dvkdl_ma = dg.dvkdl_ma
  JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
  JOIN hoadonkhudulich hd ON hd.hd_kdl_ma = dg.hd_kdl_ma
  JOIN khachhang kh ON kh.kh_ma = hd.kh_ma
  WHERE dm.kdl_ma = $1
  UNION ALL
  SELECT 'diem-tham-quan'::text, dtq.dtq_ma, dtq.dtq_ten,
    dg.dgdtq_sao, dg.dgdtq_noidung, dg.dgdtq_hinhanh, dg.dgdtq_video, dg.dgdtq_thoidiem,
    dg.dgdtq_noidungphanhoi, dg.dgdtq_thoidiemphanhoi, dg.hd_kdl_ma, kh.kh_ten
  FROM danhgiadiemthamquan dg
  JOIN diem_tham_quan dtq ON dtq.dtq_ma = dg.dtq_ma
  JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
  JOIN hoadonkhudulich hd ON hd.hd_kdl_ma = dg.hd_kdl_ma
  JOIN khachhang kh ON kh.kh_ma = hd.kh_ma
  WHERE dm.kdl_ma = $1`;

const REVIEW_FILTER = `WHERE ($2::text IS NULL OR loai = $2)
    AND ($3::int IS NULL OR sao = $3)
    AND ($4::text IS NULL OR ($4 = 'da' AND thoidiemphanhoi IS NOT NULL) OR ($4 = 'chua' AND thoidiemphanhoi IS NULL))`;
const listKdlReviews = (kdlMa, f, limit, offset) => rows(
  `WITH all_reviews AS (${KDL_REVIEWS})
   SELECT * FROM all_reviews ${REVIEW_FILTER} ORDER BY thoidiem DESC LIMIT $5 OFFSET $6`,
  [kdlMa, f.loai, f.sao, f.trang_thai, limit, offset]
);
const countKdlReviews = async (kdlMa, f) => Number((await one(
  `WITH all_reviews AS (${KDL_REVIEWS}) SELECT COUNT(*)::int AS total FROM all_reviews ${REVIEW_FILTER}`,
  [kdlMa, f.loai, f.sao, f.trang_thai]
))?.total || 0);

// Endpoint công khai: tra thực thể theo *_ma (đã giải mã từ slug) để trả tên + slug mới
const findKdlEntity = (ma) => one(
  `SELECT kdl_ma, kdl_ten, kdl_danhgia FROM khudulich WHERE kdl_ma = $1 LIMIT 1`, [ma]
);
const findDvEntity = (ma) => one(
  `SELECT dv.dvkdl_ma, dv.dvkdl_ten, dm.kdl_ma, kdl.kdl_ten
   FROM dichvu_kdl dv
   JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
   JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
   WHERE dv.dvkdl_ma = $1 LIMIT 1`, [ma]
);
const findDtqEntity = (ma) => one(
  `SELECT dtq.dtq_ma, dtq.dtq_ten, dm.kdl_ma, kdl.kdl_ten
   FROM diem_tham_quan dtq
   JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
   JOIN khudulich kdl ON kdl.kdl_ma = dm.kdl_ma
   WHERE dtq.dtq_ma = $1 LIMIT 1`, [ma]
);

const DV_PUBLIC = `SELECT dg.dgdvkdl_sao AS sao, dg.dgdvkdl_noidung AS noidung, dg.dgdvkdl_hinhanh AS hinhanh,
    dg.dgdvkdl_video AS video, dg.dgdvkdl_thoidiem AS thoidiem,
    dg.dgdvkdl_noidungphanhoi AS noidungphanhoi, dg.dgdvkdl_thoidiemphanhoi AS thoidiemphanhoi, kh.kh_ten AS kh_ten
  FROM danhgiakdl dg
  JOIN hoadonkhudulich hd ON hd.hd_kdl_ma = dg.hd_kdl_ma
  JOIN khachhang kh ON kh.kh_ma = hd.kh_ma
  WHERE dg.dvkdl_ma = $1`;

const DTQ_PUBLIC = `SELECT dg.dgdtq_sao AS sao, dg.dgdtq_noidung AS noidung, dg.dgdtq_hinhanh AS hinhanh,
    dg.dgdtq_video AS video, dg.dgdtq_thoidiem AS thoidiem,
    dg.dgdtq_noidungphanhoi AS noidungphanhoi, dg.dgdtq_thoidiemphanhoi AS thoidiemphanhoi, kh.kh_ten AS kh_ten
  FROM danhgiadiemthamquan dg
  JOIN hoadonkhudulich hd ON hd.hd_kdl_ma = dg.hd_kdl_ma
  JOIN khachhang kh ON kh.kh_ma = hd.kh_ma
  WHERE dg.dtq_ma = $1`;

const listPublicKdl = (ma, limit, offset) => rows(
  `SELECT * FROM (${KDL_REVIEWS}) r ORDER BY r.thoidiem DESC LIMIT $2 OFFSET $3`, [ma, limit, offset]
);
const countPublicKdl = async (ma) => Number((await one(
  `SELECT COUNT(*)::int AS total FROM (${KDL_REVIEWS}) r`, [ma]
))?.total || 0);
const listPublicDv = (ma, limit, offset) => rows(
  `${DV_PUBLIC} ORDER BY dg.dgdvkdl_thoidiem DESC LIMIT $2 OFFSET $3`, [ma, limit, offset]
);
const countPublicDv = async (ma) => Number((await one(
  `SELECT COUNT(*)::int AS total FROM danhgiakdl WHERE dvkdl_ma = $1`, [ma]
))?.total || 0);
const listPublicDtq = (ma, limit, offset) => rows(
  `${DTQ_PUBLIC} ORDER BY dg.dgdtq_thoidiem DESC LIMIT $2 OFFSET $3`, [ma, limit, offset]
);
const countPublicDtq = async (ma) => Number((await one(
  `SELECT COUNT(*)::int AS total FROM danhgiadiemthamquan WHERE dtq_ma = $1`, [ma]
))?.total || 0);
const SUMMARY_COLS = `COUNT(*)::int AS so_danh_gia,
  COALESCE(ROUND(AVG(r.sao)::numeric, 2), 0.00) AS diem_trung_binh,
  COUNT(*) FILTER (WHERE r.sao = 1)::int AS sao_1,
  COUNT(*) FILTER (WHERE r.sao = 2)::int AS sao_2,
  COUNT(*) FILTER (WHERE r.sao = 3)::int AS sao_3,
  COUNT(*) FILTER (WHERE r.sao = 4)::int AS sao_4,
  COUNT(*) FILTER (WHERE r.sao = 5)::int AS sao_5`;
const summaryKdl = (ma) => one(`SELECT ${SUMMARY_COLS} FROM (${KDL_RATINGS}) r`, [ma]);
const summaryDv = (ma) => one(
  `SELECT COUNT(*)::int AS so_danh_gia,
     COALESCE(ROUND(AVG(dgdvkdl_sao)::numeric, 2), 0.00) AS diem_trung_binh,
     COUNT(*) FILTER (WHERE dgdvkdl_sao = 1)::int AS sao_1,
     COUNT(*) FILTER (WHERE dgdvkdl_sao = 2)::int AS sao_2,
     COUNT(*) FILTER (WHERE dgdvkdl_sao = 3)::int AS sao_3,
     COUNT(*) FILTER (WHERE dgdvkdl_sao = 4)::int AS sao_4,
     COUNT(*) FILTER (WHERE dgdvkdl_sao = 5)::int AS sao_5
   FROM danhgiakdl WHERE dvkdl_ma = $1`, [ma]
);
const summaryDtq = (ma) => one(
  `SELECT COUNT(*)::int AS so_danh_gia,
     COALESCE(ROUND(AVG(dgdtq_sao)::numeric, 2), 0.00) AS diem_trung_binh,
     COUNT(*) FILTER (WHERE dgdtq_sao = 1)::int AS sao_1,
     COUNT(*) FILTER (WHERE dgdtq_sao = 2)::int AS sao_2,
     COUNT(*) FILTER (WHERE dgdtq_sao = 3)::int AS sao_3,
     COUNT(*) FILTER (WHERE dgdtq_sao = 4)::int AS sao_4,
     COUNT(*) FILTER (WHERE dgdtq_sao = 5)::int AS sao_5
   FROM danhgiadiemthamquan WHERE dtq_ma = $1`, [ma]
);

module.exports = {
  listKdlReviews, countKdlReviews,
  findKdlEntity, findDvEntity, findDtqEntity,
  listPublicKdl, countPublicKdl, listPublicDv, countPublicDv, listPublicDtq, countPublicDtq,
  summaryKdl, summaryDv, summaryDtq,
};
