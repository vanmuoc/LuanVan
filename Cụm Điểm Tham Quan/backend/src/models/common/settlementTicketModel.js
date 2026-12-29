const db = require('../../config/db');
const q = (sql, params, client = db) => client.query(sql, params);
const rowsOf = async (sql, params, client) => (await q(sql, params, client)).rows;

const FILTER_STATUS = (col, p = '$1') =>
  `(${p}::text IS NULL OR (${p} = 'da' AND ${col} = TRUE) OR (${p} = 'chua' AND ${col} = FALSE))`;
const FEE_SELECT = `SELECT p.pttps_ma, p.pttps_thoidiemtao, p.pttps_tongtien, p.pttps_trangthai,
    p.pttps_thoidiemthanhtoan, p.pttps_ghichu, p.kdl_ma, k.kdl_ten, p.nhg_ma, p.stmdtdl_ma,
    p.ttnt_stmdtdl_sotaikhoan, nh.nhg_ten, nh.nhg_bin, tk.ttnt_stmdtdl_tentaikhoan AS ten_chu_tk,
    (SELECT COUNT(*)::int FROM hoadonkdltheokdl s WHERE s.pttps_ma = p.pttps_ma) AS so_don
  FROM phieutattoanphisan p JOIN khudulich k ON k.kdl_ma = p.kdl_ma
  JOIN nganhang nh ON nh.nhg_ma = p.nhg_ma
  JOIN thongtinnhantien_stmdtdl tk ON tk.nhg_ma = p.nhg_ma AND tk.stmdtdl_ma = p.stmdtdl_ma
    AND tk.ttnt_stmdtdl_sotaikhoan = p.ttnt_stmdtdl_sotaikhoan`;
const SUBSIDY_SELECT = `SELECT p.pttg_ma, p.pttg_thoidiemtao, p.pttg_tongtien, p.pttg_trangthai,
    p.pttg_thoidiemthanhtoan, p.pttg_ghichu, p.kdl_ma, k.kdl_ten, p.stmdtdl_ma, p.nhg_ma,
    p.ttnt_kdl_sotaikhoan, nh.nhg_ten, nh.nhg_bin, tk.ttnt_kdl_tenchutaikhoan AS ten_chu_tk,
    (SELECT COUNT(*)::int FROM hoadonkdltheokdl s WHERE s.pttg_ma = p.pttg_ma) AS so_don
  FROM phieutrogiagiamgiasan p JOIN khudulich k ON k.kdl_ma = p.kdl_ma
  JOIN nganhang nh ON nh.nhg_ma = p.nhg_ma
  JOIN thongtinnhantien_kdl tk ON tk.kdl_ma = p.kdl_ma AND tk.nhg_ma = p.nhg_ma
    AND tk.ttnt_kdl_sotaikhoan = p.ttnt_kdl_sotaikhoan`;

const findFeeTicket = async (ma, c = db) => (await rowsOf(`${FEE_SELECT} WHERE p.pttps_ma = $1`, [ma], c))[0] || null;
const findSubsidyTicket = async (ma, c = db) =>
  (await rowsOf(`${SUBSIDY_SELECT} WHERE p.pttg_ma = $1`, [ma], c))[0] || null;
const listFeeForKdl = (kdlMa, p, limit, offset, c = db) => rowsOf(
  `${FEE_SELECT} WHERE p.kdl_ma = $2 AND ${FILTER_STATUS('p.pttps_trangthai')}
   ORDER BY p.pttps_thoidiemtao DESC, p.pttps_ma DESC LIMIT $3 OFFSET $4`,
  [p.trangthai, kdlMa, limit, offset], c
);
const countFeeForKdl = async (kdlMa, p, c = db) => (await rowsOf(
  `SELECT COUNT(*)::int AS total FROM phieutattoanphisan p
   WHERE p.kdl_ma = $2 AND ${FILTER_STATUS('p.pttps_trangthai')}`, [p.trangthai, kdlMa], c
))[0]?.total || 0;
const listSubsidyForKdl = (kdlMa, c = db) => rowsOf(
  `${SUBSIDY_SELECT} WHERE p.kdl_ma = $1 ORDER BY p.pttg_thoidiemtao DESC, p.pttg_ma DESC LIMIT 100`,
  [kdlMa], c
);
const listSubsidyForKdlPage = (kdlMa, p, limit, offset, c = db) => rowsOf(
  `${SUBSIDY_SELECT} WHERE p.kdl_ma = $2 AND ${FILTER_STATUS('p.pttg_trangthai')}
   ORDER BY p.pttg_thoidiemtao DESC, p.pttg_ma DESC LIMIT $3 OFFSET $4`,
  [p.trangthai, kdlMa, limit, offset], c
);
const countSubsidyForKdl = async (kdlMa, p, c = db) => (await rowsOf(
  `SELECT COUNT(*)::int AS total FROM phieutrogiagiamgiasan p
   WHERE p.kdl_ma = $2 AND ${FILTER_STATUS('p.pttg_trangthai')}`, [p.trangthai, kdlMa], c
))[0]?.total || 0;
const listSubsidyForSan = (p, limit, offset, c = db) => rowsOf(
  `${SUBSIDY_SELECT} WHERE ($1::text IS NULL OR p.kdl_ma = $1) AND ${FILTER_STATUS('p.pttg_trangthai', '$2')}
   ORDER BY p.pttg_thoidiemtao DESC, p.pttg_ma DESC LIMIT $3 OFFSET $4`,
  [p.kdl_ma, p.trangthai, limit, offset], c
);
const countSubsidyForSan = async (p, c = db) => (await rowsOf(
  `SELECT COUNT(*)::int AS total FROM phieutrogiagiamgiasan p
   WHERE ($1::text IS NULL OR p.kdl_ma = $1) AND ${FILTER_STATUS('p.pttg_trangthai', '$2')}`,
  [p.kdl_ma, p.trangthai], c
))[0]?.total || 0;

// Khóa dòng phiếu rồi mới đọc kdl_ten để 2 webhook đồng thời không xử lý trùng.
const lockFeeTicket = async (ma, c = db) => {
  const row = (await rowsOf(
    `SELECT pttps_ma, pttps_tongtien AS tongtien, pttps_trangthai AS trangthai,
       kdl_ma, stmdtdl_ma, nhg_ma, ttnt_stmdtdl_sotaikhoan
     FROM phieutattoanphisan WHERE pttps_ma = $1 FOR UPDATE`, [ma], c
  ))[0];
  if (!row) return null;
  const info = (await rowsOf('SELECT kdl_ten FROM khudulich WHERE kdl_ma = $1', [row.kdl_ma], c))[0] || {};
  return { ...row, ...info };
};
const lockSubsidyTicket = async (ma, c = db) => {
  const row = (await rowsOf(
    `SELECT pttg_ma, pttg_tongtien AS tongtien, pttg_trangthai AS trangthai,
       kdl_ma, stmdtdl_ma, nhg_ma, ttnt_kdl_sotaikhoan
     FROM phieutrogiagiamgiasan WHERE pttg_ma = $1 FOR UPDATE`, [ma], c
  ))[0];
  if (!row) return null;
  const info = (await rowsOf('SELECT kdl_ten FROM khudulich WHERE kdl_ma = $1', [row.kdl_ma], c))[0] || {};
  return { ...row, ...info };
};

const findDefaultSanPayee = async (c = db) => (await rowsOf(
  `SELECT 'san' AS loai, tk.stmdtdl_ma AS owner_ma, tk.ttnt_stmdtdl_sotaikhoan AS sotaikhoan,
     tk.ttnt_stmdtdl_webhook_secret AS secret, tk.nhg_ma, tk.stmdtdl_ma,
     tk.ttnt_stmdtdl_tentaikhoan AS ten_chu_tk, nh.nhg_ten, nh.nhg_bin
   FROM thongtinnhantien_stmdtdl tk JOIN nganhang nh ON nh.nhg_ma = tk.nhg_ma
   WHERE tk.ttnt_stmdtdl_macdinh = TRUE AND tk.ttnt_stmdtdl_webhook_secret IS NOT NULL
   ORDER BY tk.stmdtdl_ma, tk.ttnt_stmdtdl_sotaikhoan LIMIT 1`, [], c
))[0] || null;
const findDefaultKdlPayee = async (kdlMa, c = db) => (await rowsOf(
  `SELECT 'kdl' AS loai, tk.kdl_ma AS owner_ma, tk.ttnt_kdl_sotaikhoan AS sotaikhoan,
     tk.ttnt_kdl_webhook_secret AS secret, tk.nhg_ma, tk.kdl_ma,
     tk.ttnt_kdl_tenchutaikhoan AS ten_chu_tk, nh.nhg_ten, nh.nhg_bin
   FROM thongtinnhantien_kdl tk JOIN nganhang nh ON nh.nhg_ma = tk.nhg_ma
   WHERE tk.kdl_ma = $1 AND tk.ttnt_kdl_macdinh = TRUE AND tk.ttnt_kdl_webhook_secret IS NOT NULL
   ORDER BY tk.ttnt_kdl_sotaikhoan LIMIT 1`, [kdlMa], c
))[0] || null;
// Tìm đúng tài khoản thụ hưởng đã lưu cố định trên phiếu (kèm secret cho dev simulate).
const findFeeTicketPayee = async (ticket, c = db) => (await rowsOf(
  `SELECT 'san' AS loai, tk.stmdtdl_ma AS owner_ma, tk.ttnt_stmdtdl_sotaikhoan AS sotaikhoan,
     tk.ttnt_stmdtdl_webhook_secret AS secret, tk.nhg_ma, tk.stmdtdl_ma
   FROM thongtinnhantien_stmdtdl tk
   WHERE tk.stmdtdl_ma = $1 AND tk.nhg_ma = $2 AND tk.ttnt_stmdtdl_sotaikhoan = $3`,
  [ticket.stmdtdl_ma, ticket.nhg_ma, ticket.ttnt_stmdtdl_sotaikhoan], c
))[0] || null;
const findSubsidyTicketPayee = async (ticket, c = db) => (await rowsOf(
  `SELECT 'kdl' AS loai, tk.kdl_ma AS owner_ma, tk.ttnt_kdl_sotaikhoan AS sotaikhoan,
     tk.ttnt_kdl_webhook_secret AS secret, tk.nhg_ma, tk.kdl_ma
   FROM thongtinnhantien_kdl tk
   WHERE tk.kdl_ma = $1 AND tk.nhg_ma = $2 AND tk.ttnt_kdl_sotaikhoan = $3`,
  [ticket.kdl_ma, ticket.nhg_ma, ticket.ttnt_kdl_sotaikhoan], c
))[0] || null;
const findSanById = async (ma, c = db) =>
  (await rowsOf('SELECT stmdtdl_ma FROM santhuongmaidientudulich WHERE stmdtdl_ma = $1', [ma], c))[0] || null;
const findFirstSan = async (c = db) =>
  (await rowsOf('SELECT stmdtdl_ma FROM santhuongmaidientudulich ORDER BY stmdtdl_ma LIMIT 1', [], c))[0] || null;
const listKdlOptions = (c = db) => rowsOf('SELECT kdl_ma, kdl_ten FROM khudulich ORDER BY kdl_ten', [], c);

module.exports = {
  findFeeTicket, findSubsidyTicket, listFeeForKdl, countFeeForKdl,
  listSubsidyForKdl, listSubsidyForKdlPage, countSubsidyForKdl, listSubsidyForSan, countSubsidyForSan,
  lockFeeTicket, lockSubsidyTicket, findDefaultSanPayee, findDefaultKdlPayee,
  findFeeTicketPayee, findSubsidyTicketPayee, findSanById, findFirstSan, listKdlOptions,
};
