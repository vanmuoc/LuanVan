const db = require('../../config/db');
const { nextCode } = require('../utils/codeGenerator');

async function notifyKdl({ kdl_ma, ten, noidung, files = [], images = [] }, client = db) {
  const tbkdl_ma = await nextCode('TBKDL', 'thongbao_kdl', 'tbkdl_ma', 6, client);
  await client.query(
    `INSERT INTO thongbao_kdl (tbkdl_ma, tbkdl_ten, tbkdl_thoidiem, tbkdl_noidung, tbkdl_daxem, kdl_ma)
     VALUES ($1, $2, NOW(), $3, FALSE, $4)`,
    [tbkdl_ma, ten, noidung, kdl_ma]
  );
  for (const link of files) {
    const fma = await nextCode('TBKDLF', 'thongbao_kdl_file', 'tbkdlf_ma', 6, client);
    await client.query(
      `INSERT INTO thongbao_kdl_file (tbkdlf_ma, tbkdlf_link, tbkdl_ma) VALUES ($1, $2, $3)`,
      [fma, link, tbkdl_ma]
    );
  }
  for (let i = 0; i < images.length; i += 1) {
    const img = typeof images[i] === 'string' ? { link: images[i], mota: null } : images[i];
    const hma = await nextCode('TBKDLH', 'thongbao_kdl_hinh_anh', 'tbkdlh_ma', 6, client);
    await client.query(
      `INSERT INTO thongbao_kdl_hinh_anh (tbkdlh_ma, tbkdlh_link, tbkdlh_mota, tbkdlh_thutu, tbkdl_ma)
       VALUES ($1, $2, $3, $4, $5)`,
      [hma, img.link, img.mota || null, i, tbkdl_ma]
    );
  }
  return tbkdl_ma;
}

async function notifyKh({ kh_ma, ten, noidung, files = [], images = [] }, client = db) {
  const tbkh_ma = await nextCode('TBKH', 'thongbao_kh', 'tbkh_ma', 6, client);
  await client.query(
    `INSERT INTO thongbao_kh (tbkh_ma, tbkh_ten, tbkh_thoidiem, tbkh_noidung, tbkh_daxem, kh_ma)
     VALUES ($1, $2, NOW(), $3, FALSE, $4)`,
    [tbkh_ma, ten, noidung, kh_ma]
  );
  for (const link of files) {
    const fma = await nextCode('TBKHF', 'thongbao_kh_file', 'tbkhf_ma', 6, client);
    await client.query(
      `INSERT INTO thongbao_kh_file (tbkhf_ma, tbkhf_link, tbkh_ma) VALUES ($1, $2, $3)`,
      [fma, link, tbkh_ma]
    );
  }
  for (let i = 0; i < images.length; i += 1) {
    const img = typeof images[i] === 'string' ? { link: images[i], mota: null } : images[i];
    const hma = await nextCode('TBKHH', 'thongbao_kh_hinh_anh', 'tbkhh_ma', 6, client);
    await client.query(
      `INSERT INTO thongbao_kh_hinh_anh (tbkhh_ma, tbkhh_link, tbkhh_mota, tbkhh_thutu, tbkh_ma)
       VALUES ($1, $2, $3, $4, $5)`,
      [hma, img.link, img.mota || null, i, tbkh_ma]
    );
  }
  return tbkh_ma;
}

async function notifySan({ stmdtdl_ma, ten, noidung, files = [], images = [] }, client = db) {
  let targetSanMa = stmdtdl_ma;
  if (!targetSanMa) {
    const { rows } = await client.query(`SELECT stmdtdl_ma FROM santhuongmaidientudulich ORDER BY stmdtdl_ma LIMIT 1`);
    targetSanMa = rows[0]?.stmdtdl_ma;
  }
  if (!targetSanMa) return null;

  const tbs_ma = await nextCode('TBS', 'thongbao_san', 'tbs_ma', 6, client);
  await client.query(
    `INSERT INTO thongbao_san (tbs_ma, tbs_ten, tbs_thoidiem, tbs_noidung, tbs_daxem, stmdtdl_ma)
     VALUES ($1, $2, NOW(), $3, FALSE, $4)`,
    [tbs_ma, ten, noidung, targetSanMa]
  );
  for (const link of files) {
    const fma = await nextCode('TBSF', 'thongbao_san_file', 'tbsf_ma', 6, client);
    await client.query(
      `INSERT INTO thongbao_san_file (tbsf_ma, tbsf_link, tbs_ma) VALUES ($1, $2, $3)`,
      [fma, link, tbs_ma]
    );
  }
  for (let i = 0; i < images.length; i += 1) {
    const img = typeof images[i] === 'string' ? { link: images[i], mota: null } : images[i];
    const hma = await nextCode('TBSH', 'thongbao_san_hinh_anh', 'tbsh_ma', 6, client);
    await client.query(
      `INSERT INTO thongbao_san_hinh_anh (tbsh_ma, tbsh_link, tbsh_mota, tbsh_thutu, tbs_ma)
       VALUES ($1, $2, $3, $4, $5)`,
      [hma, img.link, img.mota || null, i, tbs_ma]
    );
  }
  return tbs_ma;
}

module.exports = { notifyKdl, notifyKh, notifySan };
