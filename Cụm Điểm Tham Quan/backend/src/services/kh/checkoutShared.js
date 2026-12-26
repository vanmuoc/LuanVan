const { calcMarkupPrice, fromCents } = require('../../shared/utils/money');
const { encodeEntitySlug, decodeEntitySlug } = require('../../shared/utils/slugToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

function fail(status, code, message) {
  return new AppError(code, status, message);
}

function decodeOrFail(token, message) {
  try {
    return decodeEntitySlug(token);
  } catch (_) {
    throw fail(422, ERROR_CODES.VALIDATION_ERROR, message);
  }
}

function hhmm(value) {
  return String(value || '').slice(0, 5);
}

function priceLine(line) {
  if (line.gia === null || line.gia === undefined) {
    throw fail(422, ERROR_CODES.VALIDATION_ERROR, `${line.ten} chưa có giá nên chưa thể đặt`);
  }
  const markup = calcMarkupPrice(line.gia, line.pcks_phantram ?? '0');
  const qty = BigInt(line.soluong);
  return {
    ...line,
    dongia: markup.gia_khach,
    thanhtien: fromCents(markup.customerCents * qty),
    chieckhau: fromCents(markup.feeCents * qty),
    thanhtienCents: markup.customerCents * qty,
    chieckhauCents: markup.feeCents * qty,
  };
}

function decodeSelections(payload) {
  const sanMa = payload.mgg_san_token
    ? decodeOrFail(payload.mgg_san_token, 'Mã giảm giá Sàn không hợp lệ')
    : null;
  const kdl = new Map();
  for (const item of payload.mgg_kdl_tokens || []) {
    const kdlMa = decodeOrFail(item.kdl_slug, 'Khu du lịch trong mã giảm giá không hợp lệ');
    const mggMa = decodeOrFail(item.mgg_token, 'Mã giảm giá Khu du lịch không hợp lệ');
    if (!kdl.has(kdlMa)) kdl.set(kdlMa, mggMa);
  }
  return { sanMa, kdl };
}

function itemDto(line) {
  return {
    loai: line.loai,
    ten: line.ten,
    slug: encodeEntitySlug(line.ten, line.ma),
    kdl_ten: line.kdl_ten,
    kdl_slug: encodeEntitySlug(line.kdl_ten, line.kdl_ma),
    dtv_ten: line.dtv_ten,
    kgpvkdl_ten: line.kgpvkdl_ten,
    gio_bat_dau: hhmm(line.kgpvkdl_batdau),
    gio_ket_thuc: hhmm(line.kgpvkdl_ketthuc),
    ngay: line.ngay,
    gio: line.gio,
    soluong: Number(line.soluong),
    dongia: line.dongia,
    thanhtien: line.thanhtien,
  };
}

function previewDto(lt, computed) {
  return {
    lt: {
      lt_token: encodeEntitySlug(lt.lt_ten, lt.lt_ma),
      lt_ten: lt.lt_ten,
      lt_ngaybatdau: lt.lt_ngaybatdau,
      lt_ngayketthuc: lt.lt_ngayketthuc,
    },
    suborders: computed.suborders.map((sub) => ({
      kdl_slug: encodeEntitySlug(sub.kdl_ten, sub.kdl_ma),
      kdl_ten: sub.kdl_ten,
      tong_dich_vu: fromCents(sub.tongDv),
      tong_diem_tham_quan: fromCents(sub.tongDtq),
      giam_kdl: fromCents(sub.giamKdl),
      giam_san: fromCents(sub.giamSan),
      thanh_toan: fromCents(sub.thanhToan),
      items: sub.items.map(itemDto),
    })),
    totals: {
      tong_dich_vu: fromCents(computed.totals.tongDv),
      tong_diem_tham_quan: fromCents(computed.totals.tongDtq),
      tong_chieckhau: fromCents(computed.totals.chieckhauDv + computed.totals.chieckhauDtq),
      giam_kdl: fromCents(computed.totals.giamKdl),
      giam_san: fromCents(computed.totals.giamSan),
      thanh_toan: fromCents(computed.totals.thanhToan),
    },
  };
}

function kdlVoucherDto(row) {
  return {
    token: encodeEntitySlug(row.mgg_kdl_ten, row.mgg_kdl_ma),
    ten: row.mgg_kdl_ten,
    phantram: row.mgg_kdl_phantram == null ? null : String(row.mgg_kdl_phantram),
    giam_toi_da: row.mgg_kdl_sotiengiamtoidamoilan == null ? null : String(row.mgg_kdl_sotiengiamtoidamoilan),
  };
}

function sanVoucherDto(row) {
  return {
    token: encodeEntitySlug(row.mgg_san_ten, row.mgg_san_ma),
    ten: row.mgg_san_ten,
    mo_ta: row.mgg_san_mota,
    phantram: String(row.mgg_san_phantramgiam),
    gia_tri_toi_thieu: row.mgg_san_giatridontoithieu == null ? null : String(row.mgg_san_giatridontoithieu),
  };
}

module.exports = {
  fail,
  decodeOrFail,
  hhmm,
  priceLine,
  decodeSelections,
  itemDto,
  previewDto,
  kdlVoucherDto,
  sanVoucherDto,
};
