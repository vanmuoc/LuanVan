const lockModel = require('../../models/kh/checkoutLockModel');
const voucherModel = require('../../models/kh/checkoutVoucherModel');
const dvAutoStock = require('../../models/common/dvAutoStockModel');
const dtqAutoStock = require('../../models/common/dtqAutoStockModel');
const { fail } = require('./checkoutShared');
const { toCents } = require('../../shared/utils/money');
const { ERROR_CODES } = require('../../shared/errors/codes');

async function lockStock(priced, client) {
  const dv = new Map();
  const dtq = new Map();
  for (const line of priced) {
    const bucket = line.loai === 'dich-vu' ? dv : dtq;
    const key = `${line.dtv_ma}|${line.ma}|${line.kgpvkdl_ma}|${line.ngay}`;
    const need = bucket.get(key) || {
      key, need: 0, ten: line.ten, ngay: line.ngay, dtq_ma: line.ma, dvkdl_ma: line.ma,
      dtv_ma: line.dtv_ma, kgpvkdl_ma: line.kgpvkdl_ma,
    };
    need.need += Number(line.soluong);
    bucket.set(key, need);
  }
  for (const key of [...dv.keys()].sort()) {
    const need = dv.get(key);
    let row = await lockModel.lockDvStock(need, client);
    if (!row) {
      await dvAutoStock.ensureSingle(need.dvkdl_ma, need.dtv_ma, need.kgpvkdl_ma, need.ngay, client);
      row = await lockModel.lockDvStock(need, client);
    }
    if (!row || Number(row.dvkdlton_soluongton) < need.need) {
      throw fail(409, ERROR_CODES.CONFLICT, `Không đủ vé cho ${need.ten} ngày ${need.ngay}`);
    }
  }
  for (const key of [...dtq.keys()].sort()) {
    const need = dtq.get(key);
    let row = await lockModel.lockDtqStock(need, client);
    if (!row) {
      await dtqAutoStock.ensureSingle(need.dtq_ma, need.dtv_ma, need.kgpvkdl_ma, need.ngay, client);
      row = await lockModel.lockDtqStock(need, client);
    }
    if (!row || Number(row.dtqton_soluongton) < need.need) {
      throw fail(409, ERROR_CODES.CONFLICT, `Không đủ vé cho ${need.ten} ngày ${need.ngay}`);
    }
  }
  return { dv, dtq };
}

async function lockVouchers(kdlSel, kdlMas, sanMa, gTotal, client) {
  for (const kdlMa of kdlSel.keys()) {
    if (!kdlMas.includes(kdlMa)) {
      throw fail(422, ERROR_CODES.VALIDATION_ERROR, 'Mã giảm giá không khớp Khu du lịch trong giỏ');
    }
  }
  const now = Date.now();
  const kdlRows = new Map();
  for (const kdlMa of [...kdlSel.keys()].sort()) {
    const row = await voucherModel.lockVoucherKdl(kdlSel.get(kdlMa), client);
    if (!row || row.kdl_ma !== kdlMa || !row.mgg_kdl_trangthai || Number(row.mgg_kdl_soluongconlai) <= 0
      || new Date(row.mgg_kdl_thoigianbatdau).getTime() > now
      || new Date(row.mgg_kdl_thoigianketthuc).getTime() < now) {
      throw fail(422, ERROR_CODES.VALIDATION_ERROR, 'Mã giảm giá Khu du lịch không còn hiệu lực');
    }
    kdlRows.set(kdlMa, row);
  }
  let sanRow = null;
  if (sanMa) {
    sanRow = await voucherModel.lockVoucherSan(sanMa, client);
    if (!sanRow || !sanRow.mgg_san_trangthai || Number(sanRow.mgg_san_soluongconlai) <= 0
      || new Date(sanRow.mgg_san_thoidiembatdau).getTime() > now
      || new Date(sanRow.mgg_san_thoidiemketthuc).getTime() < now
      || toCents(sanRow.mgg_san_giatridontoithieu || '0') > gTotal) {
      throw fail(422, ERROR_CODES.VALIDATION_ERROR, 'Mã giảm giá Sàn không còn hiệu lực');
    }
  }
  return { sanRow, kdlRows };
}

module.exports = { lockStock, lockVouchers };
