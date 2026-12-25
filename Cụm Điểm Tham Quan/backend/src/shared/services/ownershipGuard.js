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

module.exports = { assertDichVuOwnedByKdl, assertDtqOwnedByKdl };
