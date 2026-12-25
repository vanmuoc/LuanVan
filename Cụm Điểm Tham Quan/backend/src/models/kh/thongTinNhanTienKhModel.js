const db = require('../../config/db');

// Tài khoản nhận tiền hoàn của Khách hàng: CHỈ có thông tin tài khoản ngân hàng (KHÔNG có SePay/Webhook)
async function listByKhMa(khMa, client = db) {
  const { rows } = await client.query(
    `SELECT tk.ttnt_kh_sotaikhoan, tk.ttnt_kh_tenchutaikhoan, tk.ttnt_kh_macdinh,
            tk.kh_ma, tk.nhg_ma, nh.nhg_ten, nh.nhg_logo, nh.nhg_bin
     FROM thongtinnhantien_kh tk
     JOIN nganhang nh ON nh.nhg_ma = tk.nhg_ma
     WHERE tk.kh_ma = $1
     ORDER BY tk.ttnt_kh_macdinh DESC, nh.nhg_ten ASC, tk.ttnt_kh_sotaikhoan ASC
     LIMIT 100`,
    [khMa]
  );
  return rows;
}

async function findOne(khMa, nhgMa, soTaiKhoan, client = db) {
  const { rows } = await client.query(
    `SELECT tk.ttnt_kh_sotaikhoan, tk.ttnt_kh_tenchutaikhoan, tk.ttnt_kh_macdinh,
            tk.kh_ma, tk.nhg_ma, nh.nhg_ten, nh.nhg_logo, nh.nhg_bin
     FROM thongtinnhantien_kh tk
     JOIN nganhang nh ON nh.nhg_ma = tk.nhg_ma
     WHERE tk.kh_ma = $1 AND tk.nhg_ma = $2 AND tk.ttnt_kh_sotaikhoan = $3
     LIMIT 1`,
    [khMa, nhgMa, soTaiKhoan]
  );
  return rows[0] || null;
}

async function countByKhMa(khMa, client = db) {
  const { rows } = await client.query(
    `SELECT COUNT(*)::int AS cnt FROM thongtinnhantien_kh WHERE kh_ma = $1`,
    [khMa]
  );
  return rows[0]?.cnt || 0;
}

async function clearDefault(khMa, client = db) {
  await client.query(
    `UPDATE thongtinnhantien_kh SET ttnt_kh_macdinh = FALSE WHERE kh_ma = $1 AND ttnt_kh_macdinh = TRUE`,
    [khMa]
  );
}

async function insertAccount(data, client = db) {
  await client.query(
    `INSERT INTO thongtinnhantien_kh (ttnt_kh_sotaikhoan, ttnt_kh_tenchutaikhoan, ttnt_kh_macdinh, kh_ma, nhg_ma)
     VALUES ($1, $2, $3, $4, $5)`,
    [data.ttnt_kh_sotaikhoan, data.ttnt_kh_tenchutaikhoan, data.ttnt_kh_macdinh, data.kh_ma, data.nhg_ma]
  );
  return findOne(data.kh_ma, data.nhg_ma, data.ttnt_kh_sotaikhoan, client);
}

async function updateAccount(khMa, oldNhgMa, oldStk, patch, client = db) {
  await client.query(
    `UPDATE thongtinnhantien_kh
     SET nhg_ma = $4,
         ttnt_kh_sotaikhoan = $5,
         ttnt_kh_tenchutaikhoan = $6,
         ttnt_kh_macdinh = $7
     WHERE kh_ma = $1 AND nhg_ma = $2 AND ttnt_kh_sotaikhoan = $3`,
    [
      khMa,
      oldNhgMa,
      oldStk,
      patch.nhg_ma,
      patch.ttnt_kh_sotaikhoan,
      patch.ttnt_kh_tenchutaikhoan,
      patch.ttnt_kh_macdinh,
    ]
  );
  return findOne(khMa, patch.nhg_ma, patch.ttnt_kh_sotaikhoan, client);
}

async function deleteAccount(khMa, nhgMa, soTaiKhoan, client = db) {
  const res = await client.query(
    `DELETE FROM thongtinnhantien_kh WHERE kh_ma = $1 AND nhg_ma = $2 AND ttnt_kh_sotaikhoan = $3`,
    [khMa, nhgMa, soTaiKhoan]
  );
  return res.rowCount;
}

module.exports = {
  listByKhMa,
  findOne,
  countByKhMa,
  clearDefault,
  insertAccount,
  updateAccount,
  deleteAccount,
};
