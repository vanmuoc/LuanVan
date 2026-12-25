const db = require('../../config/db');

// TUYỆT ĐỐI KHÔNG BAO GIỜ SELECT ttnt_kdl_webhook_secret TRẢ RA API (WRITE_ONLY)
const SAFE_SELECT = `
  tk.ttnt_kdl_sotaikhoan,
  tk.ttnt_kdl_tenchutaikhoan,
  tk.ttnt_kdl_macdinh,
  tk.ttnt_kdl_webhook_token,
  (tk.ttnt_kdl_webhook_secret IS NOT NULL) AS da_luu_secret,
  tk.ttnt_kdl_thoidiemluusecret,
  tk.kdl_ma,
  tk.nhg_ma,
  nh.nhg_ten,
  nh.nhg_logo,
  nh.nhg_bin
`;

async function listByKdlMa(kdlMa, client = db) {
  const { rows } = await client.query(
    `SELECT ${SAFE_SELECT}
     FROM thongtinnhantien_kdl tk
     JOIN nganhang nh ON nh.nhg_ma = tk.nhg_ma
     WHERE tk.kdl_ma = $1
     ORDER BY tk.ttnt_kdl_macdinh DESC, nh.nhg_ten ASC, tk.ttnt_kdl_sotaikhoan ASC
     LIMIT 100`,
    [kdlMa]
  );
  return rows;
}

async function findOne(kdlMa, nhgMa, soTaiKhoan, client = db) {
  const { rows } = await client.query(
    `SELECT ${SAFE_SELECT}
     FROM thongtinnhantien_kdl tk
     JOIN nganhang nh ON nh.nhg_ma = tk.nhg_ma
     WHERE tk.kdl_ma = $1 AND tk.nhg_ma = $2 AND tk.ttnt_kdl_sotaikhoan = $3
     LIMIT 1`,
    [kdlMa, nhgMa, soTaiKhoan]
  );
  return rows[0] || null;
}

async function clearDefault(kdlMa, client = db) {
  await client.query(
    `UPDATE thongtinnhantien_kdl SET ttnt_kdl_macdinh = FALSE WHERE kdl_ma = $1 AND ttnt_kdl_macdinh = TRUE`,
    [kdlMa]
  );
}

async function insertAccount(data, client = db) {
  await client.query(
    `INSERT INTO thongtinnhantien_kdl (
       ttnt_kdl_sotaikhoan, ttnt_kdl_tenchutaikhoan, ttnt_kdl_macdinh,
       ttnt_kdl_webhook_token, ttnt_kdl_webhook_secret, ttnt_kdl_thoidiemluusecret,
       kdl_ma, nhg_ma
     ) VALUES ($1, $2, $3, $4, $5, CASE WHEN $5::text IS NOT NULL THEN NOW() ELSE NULL END, $6, $7)`,
    [
      data.ttnt_kdl_sotaikhoan,
      data.ttnt_kdl_tenchutaikhoan,
      data.ttnt_kdl_macdinh,
      data.ttnt_kdl_webhook_token,
      data.ttnt_kdl_webhook_secret,
      data.kdl_ma,
      data.nhg_ma,
    ]
  );
  return findOne(data.kdl_ma, data.nhg_ma, data.ttnt_kdl_sotaikhoan, client);
}

async function updateAccount(kdlMa, oldNhgMa, oldStk, patch, client = db) {
  await client.query(
    `UPDATE thongtinnhantien_kdl
     SET nhg_ma = $4,
         ttnt_kdl_sotaikhoan = $5,
         ttnt_kdl_tenchutaikhoan = $6,
         ttnt_kdl_macdinh = $7,
         ttnt_kdl_webhook_secret = COALESCE($8::text, ttnt_kdl_webhook_secret),
         ttnt_kdl_thoidiemluusecret = CASE
           WHEN $8::text IS NOT NULL THEN NOW()
           ELSE ttnt_kdl_thoidiemluusecret
         END
     WHERE kdl_ma = $1 AND nhg_ma = $2 AND ttnt_kdl_sotaikhoan = $3`,
    [
      kdlMa,
      oldNhgMa,
      oldStk,
      patch.nhg_ma,
      patch.ttnt_kdl_sotaikhoan,
      patch.ttnt_kdl_tenchutaikhoan,
      patch.ttnt_kdl_macdinh,
      patch.ttnt_kdl_webhook_secret,
    ]
  );
  return findOne(kdlMa, patch.nhg_ma, patch.ttnt_kdl_sotaikhoan, client);
}

async function deleteAccount(kdlMa, nhgMa, soTaiKhoan, client = db) {
  const res = await client.query(
    `DELETE FROM thongtinnhantien_kdl WHERE kdl_ma = $1 AND nhg_ma = $2 AND ttnt_kdl_sotaikhoan = $3`,
    [kdlMa, nhgMa, soTaiKhoan]
  );
  return res.rowCount;
}

module.exports = {
  listByKdlMa,
  findOne,
  clearDefault,
  insertAccount,
  updateAccount,
  deleteAccount,
};
