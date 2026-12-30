const db = require('../../config/db');

// Bộ đếm điều kiện tiên quyết cho Dịch vụ / Điểm tham quan (không SELECT webhook_secret).
async function rows(sql, params, client) {
  const res = await client.query(sql, params);
  return res.rows;
}

async function one(sql, params, client) {
  const list = await rows(sql, params, client);
  return list[0] || null;
}

const countKdv = async (kdlMa, client = db) => {
  const row = await one(`SELECT COUNT(*)::int AS so FROM khudichvu WHERE kdl_ma = $1`, [kdlMa], client);
  return row ? row.so : 0;
};

const countDanhMucDv = async (kdlMa, client = db) => {
  const row = await one(`SELECT COUNT(*)::int AS so FROM danhmucdv_kdl WHERE kdl_ma = $1`, [kdlMa], client);
  return row ? row.so : 0;
};

const countDanhMucDtq = async (kdlMa, client = db) => {
  const row = await one(`SELECT COUNT(*)::int AS so FROM danhmucdiemthamquan WHERE kdl_ma = $1`, [kdlMa], client);
  return row ? row.so : 0;
};

const countLeafNganh = async (client = db) => {
  const row = await one(
    `SELECT COUNT(*)::int AS so
     FROM nganhdichvu n
     WHERE NOT EXISTS (SELECT 1 FROM nganhdichvu c WHERE c.ndv_ma_cha = n.ndv_ma)`,
    [],
    client
  );
  return row ? row.so : 0;
};

/** Trạng thái tài khoản nhận tiền: tổng số, số đã lưu secret, số mặc định hợp lệ. */
const kdlPayeeStatus = async (kdlMa, client = db) => {
  const row = await one(
    `SELECT COUNT(*)::int AS so_tai_khoan,
            COUNT(*) FILTER (WHERE ttnt_kdl_webhook_secret IS NOT NULL)::int AS so_co_secret,
            COUNT(*) FILTER (WHERE ttnt_kdl_webhook_secret IS NOT NULL AND ttnt_kdl_macdinh = TRUE)::int AS so_mac_dinh
     FROM thongtinnhantien_kdl
     WHERE kdl_ma = $1`,
    [kdlMa],
    client
  );
  return row || { so_tai_khoan: 0, so_co_secret: 0, so_mac_dinh: 0 };
};

module.exports = { countKdv, countDanhMucDv, countDanhMucDtq, countLeafNganh, kdlPayeeStatus };
