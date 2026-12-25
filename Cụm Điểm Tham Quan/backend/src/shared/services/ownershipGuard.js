const db = require('../../config/db');
const { AppError } = require('../errors/AppError');
const { ERROR_CODES } = require('../errors/codes');

async function assertDichVuOwnedByKdl(dvkdlMa, kdlMa, client = db) {
  const { rows } = await client.query(
    `SELECT dv.dvkdl_ma
     FROM dichvu_kdl dv
     JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
     WHERE dv.dvkdl_ma = $1 AND dm.kdl_ma = $2
     LIMIT 1`,
    [dvkdlMa, kdlMa]
  );
  if (!rows.length) {
    throw new AppError(ERROR_CODES.FORBIDDEN, 403, 'Dịch vụ không thuộc Khu du lịch của bạn');
  }
}

async function assertDtqOwnedByKdl(dtqMa, kdlMa, client = db) {
  const { rows } = await client.query(
    `SELECT dtq.dtq_ma
     FROM diem_tham_quan dtq
     JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
     WHERE dtq.dtq_ma = $1 AND dm.kdl_ma = $2
     LIMIT 1`,
    [dtqMa, kdlMa]
  );
  if (!rows.length) {
    throw new AppError(ERROR_CODES.FORBIDDEN, 403, 'Điểm tham quan không thuộc Khu du lịch của bạn');
  }
}

function uniqIds(list) {
  return [...new Set((Array.isArray(list) ? list : []).map((x) => String(x ?? '').trim()).filter(Boolean))];
}

async function assertKdvListOwnedByKdl(kdvMaList, kdlMa, client = db) {
  const ids = uniqIds(kdvMaList);
  if (!ids.length) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Vui lòng chọn ít nhất 1 khu dịch vụ');
  }
  const { rows } = await client.query(
    `SELECT kdv_ma FROM khudichvu WHERE kdv_ma = ANY($1::varchar[]) AND kdl_ma = $2`,
    [ids, kdlMa]
  );
  if (rows.length !== ids.length) {
    throw new AppError(ERROR_CODES.FORBIDDEN, 403, 'Khu dịch vụ không thuộc Khu du lịch của bạn');
  }
}

async function assertKhungGioListOwnedByKdl(kgMaList, kdlMa, client = db) {
  const ids = uniqIds(kgMaList);
  if (!ids.length) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Vui lòng chọn ít nhất 1 khung giờ phục vụ');
  }
  const { rows } = await client.query(
    `SELECT kgpvkdl_ma, kgpvkdl_trangthai FROM khunggiophucvu
     WHERE kgpvkdl_ma = ANY($1::varchar[]) AND kdl_ma = $2`,
    [ids, kdlMa]
  );
  if (rows.length !== ids.length) {
    throw new AppError(ERROR_CODES.FORBIDDEN, 403, 'Khung giờ không thuộc Khu du lịch của bạn');
  }
  if (rows.some((row) => row.kgpvkdl_trangthai !== true)) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Khung giờ đã ngừng phục vụ, vui lòng chọn khung giờ khác');
  }
}

async function assertDanhMucDvOwnedByKdl(dmdvkdlMa, kdlMa, client = db) {
  const { rows } = await client.query(
    `SELECT dmdvkdl_ma FROM danhmucdv_kdl WHERE dmdvkdl_ma = $1 AND kdl_ma = $2 LIMIT 1`,
    [dmdvkdlMa, kdlMa]
  );
  if (!rows.length) {
    throw new AppError(ERROR_CODES.FORBIDDEN, 403, 'Danh mục dịch vụ không thuộc Khu du lịch của bạn');
  }
}

async function assertDanhMucDtqOwnedByKdl(dmdtqMa, kdlMa, client = db) {
  const { rows } = await client.query(
    `SELECT dmdtq_ma FROM danhmucdiemthamquan WHERE dmdtq_ma = $1 AND kdl_ma = $2 LIMIT 1`,
    [dmdtqMa, kdlMa]
  );
  if (!rows.length) {
    throw new AppError(ERROR_CODES.FORBIDDEN, 403, 'Danh mục điểm tham quan không thuộc Khu du lịch của bạn');
  }
}

async function assertLeafNganhDichVu(ndvMa, client = db) {
  const { rows } = await client.query(
    `SELECT n.ndv_ma, (SELECT COUNT(*)::int FROM nganhdichvu c WHERE c.ndv_ma_cha = n.ndv_ma) AS so_con
     FROM nganhdichvu n WHERE n.ndv_ma = $1 LIMIT 1`,
    [ndvMa]
  );
  const row = rows[0];
  if (!row) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Ngành dịch vụ đã chọn không tồn tại');
  }
  if (row.so_con > 0) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      422,
      'Chỉ được chọn ngành dịch vụ lá cuối (ngành không còn ngành con)'
    );
  }
}

module.exports = {
  assertDichVuOwnedByKdl,
  assertDtqOwnedByKdl,
  assertKdvListOwnedByKdl,
  assertKhungGioListOwnedByKdl,
  assertDanhMucDvOwnedByKdl,
  assertDanhMucDtqOwnedByKdl,
  assertLeafNganhDichVu,
};
