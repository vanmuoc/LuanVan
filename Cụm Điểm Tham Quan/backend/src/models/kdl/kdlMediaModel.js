const db = require('../../config/db');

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
  listHinhAnh,
  insertHinhAnh,
  setMainHinhAnh,
  deleteHinhAnh,
  listVideo,
  insertVideo,
  deleteVideo,
};
