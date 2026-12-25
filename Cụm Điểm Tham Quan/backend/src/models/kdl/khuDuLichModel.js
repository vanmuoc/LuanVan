const db = require('../../config/db');

async function findByEmail(kdlEmail, client = db) {
  const { rows } = await client.query(
    `SELECT kdl.kdl_ma, kdl.kdl_ten, kdl.kdl_mota, kdl.kdl_hinhanh, kdl.kdl_email,
            kdl.kdl_hashpass, kdl.kdl_danhgia, kdl.kdl_theodoi, kdl.dc_ma
     FROM khudulich kdl
     WHERE LOWER(kdl.kdl_email) = LOWER($1)
     LIMIT 1`,
    [kdlEmail]
  );
  return rows[0] || null;
}

async function findDetailByMa(kdlMa, client = db) {
  const { rows } = await client.query(
    `SELECT kdl.kdl_ma, kdl.kdl_ten, kdl.kdl_mota, kdl.kdl_hinhanh, kdl.kdl_email,
            kdl.kdl_danhgia, kdl.kdl_theodoi, kdl.dc_ma,
            dc.dc_mota, dc.dc_gps, dc.xa_ma,
            x.xa_ten, x.xa_gps, x.th_ma,
            t.th_ten, t.th_gps
     FROM khudulich kdl
     JOIN dia_chi dc ON dc.dc_ma = kdl.dc_ma
     JOIN xa x ON x.xa_ma = dc.xa_ma
     JOIN tinh t ON t.th_ma = x.th_ma
     WHERE kdl.kdl_ma = $1
     LIMIT 1`,
    [kdlMa]
  );
  return rows[0] || null;
}

async function findWithHashByMa(kdlMa, client = db) {
  const { rows } = await client.query(
    `SELECT kdl_ma, kdl_email, kdl_hashpass, dc_ma, kdl_hinhanh FROM khudulich WHERE kdl_ma = $1 LIMIT 1`,
    [kdlMa]
  );
  return rows[0] || null;
}

async function insertDiaChi(data, client = db) {
  await client.query(
    `INSERT INTO dia_chi (dc_ma, dc_mota, dc_gps, xa_ma) VALUES ($1, $2, $3, $4)`,
    [data.dc_ma, data.dc_mota, data.dc_gps, data.xa_ma]
  );
}

async function updateDiaChi(dcMa, patch, client = db) {
  await client.query(
    `UPDATE dia_chi SET dc_mota = $2, dc_gps = $3, xa_ma = $4 WHERE dc_ma = $1`,
    [dcMa, patch.dc_mota, patch.dc_gps, patch.xa_ma]
  );
}

async function insertKhuDuLich(data, client = db) {
  await client.query(
    `INSERT INTO khudulich (
       kdl_ma, kdl_ten, kdl_mota, kdl_hinhanh, kdl_email, kdl_hashpass, kdl_danhgia, kdl_theodoi, dc_ma
     ) VALUES ($1, $2, $3, $4, $5, $6, 0.00, 0, $7)`,
    [data.kdl_ma, data.kdl_ten, data.kdl_mota, data.kdl_hinhanh, data.kdl_email, data.kdl_hashpass, data.dc_ma]
  );
}

async function updateKhuDuLich(kdlMa, patch, client = db) {
  await client.query(
    `UPDATE khudulich
     SET kdl_ten = $2, kdl_mota = $3, kdl_hinhanh = COALESCE($4, kdl_hinhanh)
     WHERE kdl_ma = $1`,
    [kdlMa, patch.kdl_ten, patch.kdl_mota, patch.kdl_hinhanh || null]
  );
}

async function updatePassword(kdlMa, hash, client = db) {
  await client.query(`UPDATE khudulich SET kdl_hashpass = $2 WHERE kdl_ma = $1`, [kdlMa, hash]);
}

module.exports = {
  findByEmail,
  findDetailByMa,
  findWithHashByMa,
  insertDiaChi,
  updateDiaChi,
  insertKhuDuLich,
  updateKhuDuLich,
  updatePassword,
};
