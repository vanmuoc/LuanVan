const db = require('../../config/db');

const rows = async (sql, params, client = db) => (await client.query(sql, params)).rows;
const one = async (sql, params, client = db) => (await rows(sql, params, client))[0] || null;
const count = async (sql, params, client = db) => Number((await one(sql, params, client))?.total || 0);

// [KH-17] Hộp thư KH: kèm files + ảnh sắp theo thutu
const KH_LIST = `SELECT t.tbkh_ma AS ma, t.tbkh_ten AS ten, t.tbkh_thoidiem AS thoidiem,
    t.tbkh_noidung AS noidung, t.tbkh_daxem AS da_xem, t.tbkh_thoidiemxem AS thoidiem_xem,
    COALESCE((SELECT json_agg(f.tbkhf_link ORDER BY f.tbkhf_ma) FROM thongbao_kh_file f
      WHERE f.tbkh_ma = t.tbkh_ma), '[]'::json) AS files,
    COALESCE((SELECT json_agg(json_build_object('link', h.tbkhh_link, 'mota', h.tbkhh_mota) ORDER BY h.tbkhh_thutu)
      FROM thongbao_kh_hinh_anh h WHERE h.tbkh_ma = t.tbkh_ma), '[]'::json) AS images
  FROM thongbao_kh t WHERE t.kh_ma = $1 AND ($2::boolean = FALSE OR t.tbkh_daxem = FALSE)`;
const KDL_LIST = `SELECT t.tbkdl_ma AS ma, t.tbkdl_ten AS ten, t.tbkdl_thoidiem AS thoidiem,
    t.tbkdl_noidung AS noidung, t.tbkdl_daxem AS da_xem, t.tbkdl_thoidiemxem AS thoidiem_xem,
    COALESCE((SELECT json_agg(f.tbkdlf_link ORDER BY f.tbkdlf_ma) FROM thongbao_kdl_file f
      WHERE f.tbkdl_ma = t.tbkdl_ma), '[]'::json) AS files,
    COALESCE((SELECT json_agg(json_build_object('link', h.tbkdlh_link, 'mota', h.tbkdlh_mota) ORDER BY h.tbkdlh_thutu)
      FROM thongbao_kdl_hinh_anh h WHERE h.tbkdl_ma = t.tbkdl_ma), '[]'::json) AS images
  FROM thongbao_kdl t WHERE t.kdl_ma = $1 AND ($2::boolean = FALSE OR t.tbkdl_daxem = FALSE)`;
const SAN_LIST = `SELECT t.tbs_ma AS ma, t.tbs_ten AS ten, t.tbs_thoidiem AS thoidiem,
    t.tbs_noidung AS noidung, t.tbs_daxem AS da_xem, t.tbs_thoidiemxem AS thoidiem_xem,
    COALESCE((SELECT json_agg(f.tbsf_link ORDER BY f.tbsf_ma) FROM thongbao_san_file f
      WHERE f.tbs_ma = t.tbs_ma), '[]'::json) AS files,
    COALESCE((SELECT json_agg(json_build_object('link', h.tbsh_link, 'mota', h.tbsh_mota) ORDER BY h.tbsh_thutu)
      FROM thongbao_san_hinh_anh h WHERE h.tbs_ma = t.tbs_ma), '[]'::json) AS images
  FROM thongbao_san t WHERE t.stmdtdl_ma = $1 AND ($2::boolean = FALSE OR t.tbs_daxem = FALSE)`;

const listKh = (ma, unread, limit, offset) => rows(
  `${KH_LIST} ORDER BY t.tbkh_thoidiem DESC LIMIT $3 OFFSET $4`, [ma, unread, limit, offset]
);
const listKdl = (ma, unread, limit, offset) => rows(
  `${KDL_LIST} ORDER BY t.tbkdl_thoidiem DESC LIMIT $3 OFFSET $4`, [ma, unread, limit, offset]
);
const listSan = (ma, unread, limit, offset) => rows(
  `${SAN_LIST} ORDER BY t.tbs_thoidiem DESC LIMIT $3 OFFSET $4`, [ma, unread, limit, offset]
);

const countKh = (ma, unread) => count(
  `SELECT COUNT(*)::int AS total FROM thongbao_kh t WHERE t.kh_ma = $1 AND ($2::boolean = FALSE OR t.tbkh_daxem = FALSE)`, [ma, unread]
);
const countKdl = (ma, unread) => count(
  `SELECT COUNT(*)::int AS total FROM thongbao_kdl t WHERE t.kdl_ma = $1 AND ($2::boolean = FALSE OR t.tbkdl_daxem = FALSE)`, [ma, unread]
);
const countSan = (ma, unread) => count(
  `SELECT COUNT(*)::int AS total FROM thongbao_san t WHERE t.stmdtdl_ma = $1 AND ($2::boolean = FALSE OR t.tbs_daxem = FALSE)`, [ma, unread]
);

const unreadKh = (ma) => count(
  `SELECT COUNT(*)::int AS total FROM thongbao_kh WHERE kh_ma = $1 AND tbkh_daxem = FALSE`, [ma]
);
const unreadKdl = (ma) => count(
  `SELECT COUNT(*)::int AS total FROM thongbao_kdl WHERE kdl_ma = $1 AND tbkdl_daxem = FALSE`, [ma]
);
const unreadSan = (ma) => count(
  `SELECT COUNT(*)::int AS total FROM thongbao_san WHERE stmdtdl_ma = $1 AND tbs_daxem = FALSE`, [ma]
);

const markKhRead = async (ma, tbMa) => (await rows(
  `UPDATE thongbao_kh SET tbkh_daxem = TRUE, tbkh_thoidiemxem = NOW()
   WHERE tbkh_ma = $1 AND kh_ma = $2 RETURNING tbkh_ma`, [tbMa, ma]
)).length > 0;
const markKdlRead = async (ma, tbMa) => (await rows(
  `UPDATE thongbao_kdl SET tbkdl_daxem = TRUE, tbkdl_thoidiemxem = NOW()
   WHERE tbkdl_ma = $1 AND kdl_ma = $2 RETURNING tbkdl_ma`, [tbMa, ma]
)).length > 0;
const markSanRead = async (ma, tbMa) => (await rows(
  `UPDATE thongbao_san SET tbs_daxem = TRUE, tbs_thoidiemxem = NOW()
   WHERE tbs_ma = $1 AND stmdtdl_ma = $2 RETURNING tbs_ma`, [tbMa, ma]
)).length > 0;

const markKhAll = async (ma) => (await rows(
  `UPDATE thongbao_kh SET tbkh_daxem = TRUE, tbkh_thoidiemxem = NOW()
   WHERE kh_ma = $1 AND tbkh_daxem = FALSE RETURNING tbkh_ma`, [ma]
)).length;
const markKdlAll = async (ma) => (await rows(
  `UPDATE thongbao_kdl SET tbkdl_daxem = TRUE, tbkdl_thoidiemxem = NOW()
   WHERE kdl_ma = $1 AND tbkdl_daxem = FALSE RETURNING tbkdl_ma`, [ma]
)).length;
const markSanAll = async (ma) => (await rows(
  `UPDATE thongbao_san SET tbs_daxem = TRUE, tbs_thoidiemxem = NOW()
   WHERE stmdtdl_ma = $1 AND tbs_daxem = FALSE RETURNING tbs_ma`, [ma]
)).length;

// [KDL-17] Người theo dõi KDL + lọc đã từng đặt đơn trong N ngày (30/90)
const listFollowers = (kdlMa, days) => rows(
  `SELECT f.kh_ma, kh.kh_ten FROM kh_theodoi_kdl f
   JOIN khachhang kh ON kh.kh_ma = f.kh_ma
   WHERE f.kdl_ma = $1
     AND ($2::int IS NULL OR EXISTS (
       SELECT 1 FROM hoadonkdltheokdl s
       JOIN hoadonkhudulich hd ON hd.hd_kdl_ma = s.hd_kdl_ma
       WHERE s.kdl_ma = f.kdl_ma AND hd.kh_ma = f.kh_ma
         AND hd.hd_kdl_thoidiemlap >= NOW() - ($2::int * INTERVAL '1 day')))
   ORDER BY kh.kh_ten LIMIT 500`, [kdlMa, days]
);

// [SAN-13] Danh sách người nhận cho Admin Sàn
const listKdlRecipients = (q) => rows(
  `SELECT kdl_ma AS ma, kdl_ten AS ten FROM khudulich
   WHERE ($1::text IS NULL OR kdl_ten ILIKE '%' || $1 || '%')
   ORDER BY kdl_ten LIMIT 500`, [q]
);
const listKhRecipients = (q) => rows(
  `SELECT kh_ma AS ma, kh_ten AS ten FROM khachhang
   WHERE ($1::text IS NULL OR kh_ten ILIKE '%' || $1 || '%' OR kh_sdt ILIKE '%' || $1 || '%')
   ORDER BY kh_ten LIMIT 500`, [q]
);

const findKdlByMa = (ma) => one(`SELECT kdl_ma, kdl_ten FROM khudulich WHERE kdl_ma = $1 LIMIT 1`, [ma]);
const findKhByMa = (ma) => one(`SELECT kh_ma, kh_ten FROM khachhang WHERE kh_ma = $1 LIMIT 1`, [ma]);

module.exports = {
  listKh, listKdl, listSan, countKh, countKdl, countSan, unreadKh, unreadKdl, unreadSan,
  markKhRead, markKdlRead, markSanRead, markKhAll, markKdlAll, markSanAll,
  listFollowers, listKdlRecipients, listKhRecipients, findKdlByMa, findKhByMa,
};
