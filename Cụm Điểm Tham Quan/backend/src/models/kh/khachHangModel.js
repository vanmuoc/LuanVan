const db = require('../../config/db');

const PUBLIC_COLS = 'kh_ma, kh_ten, kh_gioitinh, kh_ngaysinh, kh_sdt, kh_email';

async function findBySdt(khSdt, client = db) {
  const { rows } = await client.query(
    `SELECT ${PUBLIC_COLS}, kh_matkhau FROM khachhang WHERE kh_sdt = $1 LIMIT 1`,
    [khSdt]
  );
  return rows[0] || null;
}

async function findByEmail(khEmail, excludeKhMa = null, client = db) {
  if (!khEmail) return null;
  const { rows } = await client.query(
    `SELECT kh_ma FROM khachhang
     WHERE LOWER(kh_email) = LOWER($1)
       AND ($2::varchar IS NULL OR kh_ma <> $2)
     LIMIT 1`,
    [khEmail, excludeKhMa]
  );
  return rows[0] || null;
}

async function findPublicByMa(khMa, client = db) {
  const { rows } = await client.query(
    `SELECT ${PUBLIC_COLS} FROM khachhang WHERE kh_ma = $1 LIMIT 1`,
    [khMa]
  );
  return rows[0] || null;
}

async function findWithHashByMa(khMa, client = db) {
  const { rows } = await client.query(
    `SELECT ${PUBLIC_COLS}, kh_matkhau FROM khachhang WHERE kh_ma = $1 LIMIT 1`,
    [khMa]
  );
  return rows[0] || null;
}

async function insertKhachHang(data, client = db) {
  const { rows } = await client.query(
    `INSERT INTO khachhang (kh_ma, kh_ten, kh_gioitinh, kh_ngaysinh, kh_sdt, kh_email, kh_matkhau)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${PUBLIC_COLS}`,
    [
      data.kh_ma,
      data.kh_ten,
      data.kh_gioitinh,
      data.kh_ngaysinh,
      data.kh_sdt,
      data.kh_email,
      data.kh_matkhau,
    ]
  );
  return rows[0];
}

async function updateProfile(khMa, patch, client = db) {
  const { rows } = await client.query(
    `UPDATE khachhang
     SET kh_ten = $2, kh_gioitinh = $3, kh_ngaysinh = $4, kh_email = $5
     WHERE kh_ma = $1
     RETURNING ${PUBLIC_COLS}`,
    [khMa, patch.kh_ten, patch.kh_gioitinh, patch.kh_ngaysinh, patch.kh_email]
  );
  return rows[0] || null;
}

async function updatePassword(khMa, hash, client = db) {
  await client.query(`UPDATE khachhang SET kh_matkhau = $2 WHERE kh_ma = $1`, [khMa, hash]);
}

module.exports = {
  findBySdt,
  findByEmail,
  findPublicByMa,
  findWithHashByMa,
  insertKhachHang,
  updateProfile,
  updatePassword,
};
