const db = require('../../config/db');

async function findByEmail(email, client = db) {
  const { rows } = await client.query(
    `SELECT stmdtdl_ma, stmdtdl_ten, stmdtdl_sdt, stmdtdl_email, stmdtdl_hashpass
     FROM santhuongmaidientudulich
     WHERE LOWER(stmdtdl_email) = LOWER($1)
     LIMIT 1`,
    [email]
  );
  return rows[0] || null;
}

async function findPublicByMa(stmdtdlMa, client = db) {
  const { rows } = await client.query(
    `SELECT stmdtdl_ma, stmdtdl_ten, stmdtdl_sdt, stmdtdl_email
     FROM santhuongmaidientudulich
     WHERE stmdtdl_ma = $1
     LIMIT 1`,
    [stmdtdlMa]
  );
  return rows[0] || null;
}

async function findWithHashByMa(stmdtdlMa, client = db) {
  const { rows } = await client.query(
    `SELECT stmdtdl_ma, stmdtdl_email, stmdtdl_hashpass
     FROM santhuongmaidientudulich
     WHERE stmdtdl_ma = $1
     LIMIT 1`,
    [stmdtdlMa]
  );
  return rows[0] || null;
}

async function updateProfile(stmdtdlMa, patch, client = db) {
  const { rows } = await client.query(
    `UPDATE santhuongmaidientudulich
     SET stmdtdl_ten = $2, stmdtdl_sdt = $3
     WHERE stmdtdl_ma = $1
     RETURNING stmdtdl_ma, stmdtdl_ten, stmdtdl_sdt, stmdtdl_email`,
    [stmdtdlMa, patch.stmdtdl_ten, patch.stmdtdl_sdt]
  );
  return rows[0] || null;
}

async function updatePassword(stmdtdlMa, hash, client = db) {
  await client.query(`UPDATE santhuongmaidientudulich SET stmdtdl_hashpass = $2 WHERE stmdtdl_ma = $1`, [
    stmdtdlMa,
    hash,
  ]);
}

module.exports = {
  findByEmail,
  findPublicByMa,
  findWithHashByMa,
  updateProfile,
  updatePassword,
};
