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
  // Tuyệt đối không sửa kdl_ma và kdl_email (@forbid)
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

async function listHinhAnh(kdlMa, client = db) {
  const { rows } = await client.query(
    `SELECT hsgtkdl_ma, hsgtkdl_ten, hsgtkdl_link, hsgtkdl_thutu
     FROM hinhanhgioithieukdl
     WHERE kdl_ma = $1
     ORDER BY hsgtkdl_thutu ASC, hsgtkdl_ma ASC
     LIMIT 100`,
    [kdlMa]
  );
  return rows;
}

async function insertHinhAnh(data, client = db) {
  const { rows } = await client.query(
    `INSERT INTO hinhanhgioithieukdl (hsgtkdl_ma, hsgtkdl_ten, hsgtkdl_link, hsgtkdl_thutu, kdl_ma)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING hsgtkdl_ma, hsgtkdl_ten, hsgtkdl_link, hsgtkdl_thutu`,
    [data.hsgtkdl_ma, data.hsgtkdl_ten, data.hsgtkdl_link, data.hsgtkdl_thutu, data.kdl_ma]
  );
  return rows[0];
}

async function setMainHinhAnh(kdlMa, hsgtkdlMa, client = db) {
  await client.query(
    `UPDATE hinhanhgioithieukdl SET hsgtkdl_thutu = hsgtkdl_thutu + 1 WHERE kdl_ma = $1 AND hsgtkdl_thutu = 0`,
    [kdlMa]
  );
  const { rows } = await client.query(
    `UPDATE hinhanhgioithieukdl SET hsgtkdl_thutu = 0 WHERE kdl_ma = $1 AND hsgtkdl_ma = $2 RETURNING hsgtkdl_link`,
    [kdlMa, hsgtkdlMa]
  );
  return rows[0] || null;
}

async function deleteHinhAnh(kdlMa, hsgtkdlMa, client = db) {
  const { rows } = await client.query(
    `DELETE FROM hinhanhgioithieukdl WHERE kdl_ma = $1 AND hsgtkdl_ma = $2 RETURNING hsgtkdl_link`,
    [kdlMa, hsgtkdlMa]
  );
  return rows[0] || null;
}

async function listVideo(kdlMa, client = db) {
  const { rows } = await client.query(
    `SELECT vgtkdl_ma, vgtkdl_ten, vgtkdl_link, vgtkdl_thutu
     FROM videogioithieukdl
     WHERE kdl_ma = $1
     ORDER BY vgtkdl_thutu ASC, vgtkdl_ma ASC
     LIMIT 50`,
    [kdlMa]
  );
  return rows;
}

async function insertVideo(data, client = db) {
  const { rows } = await client.query(
    `INSERT INTO videogioithieukdl (vgtkdl_ma, vgtkdl_ten, vgtkdl_link, vgtkdl_thutu, kdl_ma)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING vgtkdl_ma, vgtkdl_ten, vgtkdl_link, vgtkdl_thutu`,
    [data.vgtkdl_ma, data.vgtkdl_ten, data.vgtkdl_link, data.vgtkdl_thutu, data.kdl_ma]
  );
  return rows[0];
}

async function deleteVideo(kdlMa, vgtkdlMa, client = db) {
  const { rows } = await client.query(
    `DELETE FROM videogioithieukdl WHERE kdl_ma = $1 AND vgtkdl_ma = $2 RETURNING vgtkdl_link`,
    [kdlMa, vgtkdlMa]
  );
  return rows[0] || null;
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
  listHinhAnh,
  insertHinhAnh,
  setMainHinhAnh,
  deleteHinhAnh,
  listVideo,
  insertVideo,
  deleteVideo,
};
