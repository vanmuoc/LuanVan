const db = require('../../config/db');

// Danh sách trắng (table, column) được phép sinh mã tự động — chống tuyệt đối SQL Injection
const ALLOWED_CODE_TARGETS = Object.freeze({
  'khachhang.kh_ma': true,
  'dia_chi.dc_ma': true,
  'khudulich.kdl_ma': true,
  'hinhanhgioithieukdl.hsgtkdl_ma': true,
  'videogioithieukdl.vgtkdl_ma': true,
  'nganhang.nhg_ma': true,
  'doi_tuong_ve.dtv_ma': true,
  'loaidichvukdl.ldvkql_ma': true,
  'loaidiemthamquan.ldtq_ma': true,
  'nganhdichvu.ndv_ma': true,
  'khudichvu.kdv_ma': true,
  'danhmucdv_kdl.dmdvkdl_ma': true,
  'danhmucdiemthamquan.dmdtq_ma': true,
  'khunggiophucvu.kgpvkdl_ma': true,
  'phuphihuydonkdl.pphd_kdl_ma': true,
  'magiamgiakhudulich.mgg_kdl_ma': true,
  'magiamgiasan.mgg_san_ma': true,
  'dichvu_kdl.dvkdl_ma': true,
  'hinhanhdvkdl.hadvkdl_ma': true,
  'videodvkdl.vdvkdl_ma': true,
  'diem_tham_quan.dtq_ma': true,
  'hinhanhdtq.hadtq_ma': true,
  'videodtq.vdtq_ma': true,
  'lichtrinh.lt_ma': true,
  'hoadonkhudulich.hd_kdl_ma': true,
  'hoadonkdltheokdl.hdtkdl_madoisoat': true,
  've_dv_kdl.ve_dv_kdl_ma': true,
  've_dtq_kdl.ve_dtq_kdl_ma': true,
  'phuphi_hdkdl.pphdkdl_ma': true,
  'yeucauxulysuco_dtq.ycxlsc_kdl_ma': true,
  'minhchungsuco_ha_kdl.mcsc_kdl_ma': true,
  'hoantien_kdl.ht_kdl_ma': true,
  'phieutattoanphisan.pttps_ma': true,
  'phieutrogiagiamgiasan.pttg_ma': true,
  'giaodich_sepay.gdsp_ma': true,
  'thongbao_kdl.tbkdl_ma': true,
  'thongbao_kdl_file.tbkdlf_ma': true,
  'thongbao_kdl_hinh_anh.tbkdlh_ma': true,
  'thongbao_kh.tbkh_ma': true,
  'thongbao_kh_file.tbkhf_ma': true,
  'thongbao_kh_hinh_anh.tbkhh_ma': true,
  'thongbao_san.tbs_ma': true,
  'thongbao_san_file.tbsf_ma': true,
  'thongbao_san_hinh_anh.tbsh_ma': true,
});

async function nextCode(prefix, table, column, pad = 6, client = db) {
  const key = `${table}.${column}`;
  if (!ALLOWED_CODE_TARGETS[key]) {
    throw new Error(`Unsupported code target: ${key}`);
  }
  const cleanPrefix = String(prefix).toUpperCase().replace(/\s+/g, '');
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [key]);
  const { rows } = await client.query(
    `SELECT COALESCE(MAX(SUBSTRING(${column} FROM '\\d+$')::bigint), 0) AS max_num FROM ${table}`
  );
  const nextNum = BigInt(rows[0]?.max_num || 0) + 1n;
  return `${cleanPrefix}${nextNum.toString().padStart(pad, '0')}`;
}

module.exports = { nextCode, ALLOWED_CODE_TARGETS };
