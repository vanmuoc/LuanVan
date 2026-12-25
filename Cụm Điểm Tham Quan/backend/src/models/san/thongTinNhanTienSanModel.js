const db = require('../../config/db');

// TUYỆT ĐỐI KHÔNG SELECT ttnt_stmdtdl_webhook_secret TRẢ RA API (WRITE_ONLY)
const SAFE_BANK_SELECT = `
  tk.ttnt_stmdtdl_sotaikhoan,
  tk.ttnt_stmdtdl_tentaikhoan,
  tk.ttnt_stmdtdl_macdinh,
  tk.ttnt_stmdtdl_webhook_token,
  (tk.ttnt_stmdtdl_webhook_secret IS NOT NULL) AS da_luu_secret,
  tk.ttnt_stmdtdl_thoidiemluusecret,
  tk.nhg_ma,
  tk.stmdtdl_ma,
  nh.nhg_ten,
  nh.nhg_logo,
  nh.nhg_bin
`;

async function listBySanMa(stmdtdlMa, client = db) {
  const { rows } = await client.query(
    `SELECT ${SAFE_BANK_SELECT}
     FROM thongtinnhantien_stmdtdl tk
     JOIN nganhang nh ON nh.nhg_ma = tk.nhg_ma
     WHERE tk.stmdtdl_ma = $1
     ORDER BY tk.ttnt_stmdtdl_macdinh DESC, nh.nhg_ten ASC, tk.ttnt_stmdtdl_sotaikhoan ASC
     LIMIT 100`,
    [stmdtdlMa]
  );
  return rows;
}

async function findOne(stmdtdlMa, nhgMa, soTaiKhoan, client = db) {
  const { rows } = await client.query(
    `SELECT ${SAFE_BANK_SELECT}
     FROM thongtinnhantien_stmdtdl tk
     JOIN nganhang nh ON nh.nhg_ma = tk.nhg_ma
     WHERE tk.stmdtdl_ma = $1 AND tk.nhg_ma = $2 AND tk.ttnt_stmdtdl_sotaikhoan = $3
     LIMIT 1`,
    [stmdtdlMa, nhgMa, soTaiKhoan]
  );
  return rows[0] || null;
}

async function clearDefault(stmdtdlMa, client = db) {
  await client.query(
    `UPDATE thongtinnhantien_stmdtdl
     SET ttnt_stmdtdl_macdinh = FALSE
     WHERE stmdtdl_ma = $1 AND ttnt_stmdtdl_macdinh = TRUE`,
    [stmdtdlMa]
  );
}

async function insertAccount(data, client = db) {
  await client.query(
    `INSERT INTO thongtinnhantien_stmdtdl (
       ttnt_stmdtdl_sotaikhoan, ttnt_stmdtdl_tentaikhoan, ttnt_stmdtdl_macdinh,
       ttnt_stmdtdl_webhook_token, ttnt_stmdtdl_webhook_secret, ttnt_stmdtdl_thoidiemluusecret,
       nhg_ma, stmdtdl_ma
     ) VALUES ($1, $2, $3, $4, $5, CASE WHEN $5::text IS NOT NULL THEN NOW() ELSE NULL END, $6, $7)`,
    [
      data.ttnt_stmdtdl_sotaikhoan,
      data.ttnt_stmdtdl_tentaikhoan,
      data.ttnt_stmdtdl_macdinh,
      data.ttnt_stmdtdl_webhook_token,
      data.ttnt_stmdtdl_webhook_secret,
      data.nhg_ma,
      data.stmdtdl_ma,
    ]
  );
  return findOne(data.stmdtdl_ma, data.nhg_ma, data.ttnt_stmdtdl_sotaikhoan, client);
}

async function updateAccount(stmdtdlMa, oldNhgMa, oldStk, patch, client = db) {
  await client.query(
    `UPDATE thongtinnhantien_stmdtdl
     SET nhg_ma = $4,
         ttnt_stmdtdl_sotaikhoan = $5,
         ttnt_stmdtdl_tentaikhoan = $6,
         ttnt_stmdtdl_macdinh = $7,
         ttnt_stmdtdl_webhook_secret = COALESCE($8::text, ttnt_stmdtdl_webhook_secret),
         ttnt_stmdtdl_thoidiemluusecret = CASE
           WHEN $8::text IS NOT NULL THEN NOW()
           ELSE ttnt_stmdtdl_thoidiemluusecret
         END
     WHERE stmdtdl_ma = $1 AND nhg_ma = $2 AND ttnt_stmdtdl_sotaikhoan = $3`,
    [
      stmdtdlMa,
      oldNhgMa,
      oldStk,
      patch.nhg_ma,
      patch.ttnt_stmdtdl_sotaikhoan,
      patch.ttnt_stmdtdl_tentaikhoan,
      patch.ttnt_stmdtdl_macdinh,
      patch.ttnt_stmdtdl_webhook_secret,
    ]
  );
  return findOne(stmdtdlMa, patch.nhg_ma, patch.ttnt_stmdtdl_sotaikhoan, client);
}

async function deleteAccount(stmdtdlMa, nhgMa, soTaiKhoan, client = db) {
  const res = await client.query(
    `DELETE FROM thongtinnhantien_stmdtdl
     WHERE stmdtdl_ma = $1 AND nhg_ma = $2 AND ttnt_stmdtdl_sotaikhoan = $3`,
    [stmdtdlMa, nhgMa, soTaiKhoan]
  );
  return res.rowCount;
}

module.exports = {
  listBySanMa,
  findOne,
  clearDefault,
  insertAccount,
  updateAccount,
  deleteAccount,
};
