const {
  throwIfErrors,
  reqStr,
  optStr,
  parseOptionalBoolean,
} = require('./rules');

const DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;
const MONEY_RE = /^\d{1,12}(\.\d{1,2})?$/;

/** Nhận `datetime-local` (giờ VN) hoặc ISO có múi giờ; luôn trả ISO UTC để lưu TIMESTAMPTZ. */
function reqDateTime(val, field, label, errors) {
  const s = String(val ?? '').trim();
  if (!s) {
    errors.push({ field, message: `${label} không được để trống` });
    return null;
  }
  const normalized = DATETIME_RE.test(s) ? `${s.length === 16 ? `${s}:00` : s}+07:00` : s;
  const ms = Date.parse(normalized);
  if (!Number.isFinite(ms)) {
    errors.push({ field, message: `${label} không đúng định dạng thời gian` });
    return null;
  }
  return new Date(ms).toISOString();
}

function reqPercent(val, field, label, errors) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0 || n > 100) {
    errors.push({ field, message: `${label} phải nằm trong khoảng lớn hơn 0 và không quá 100` });
    return null;
  }
  return n.toFixed(2);
}

function optMoney(val, field, label, errors) {
  if (val === undefined || val === null || String(val).trim() === '') return null;
  const s = String(val).trim();
  if (!MONEY_RE.test(s)) {
    errors.push({ field, message: `${label} phải là số tiền không âm (tối đa 2 chữ số thập phân)` });
    return null;
  }
  return Number(s).toFixed(2);
}

function reqInt(val, field, label, errors) {
  const n = Number(val);
  if (!Number.isInteger(n) || n < 0) {
    errors.push({ field, message: `${label} phải là số nguyên không âm` });
    return null;
  }
  return n;
}

function validateTimes(batdau, ketthuc, field, errors) {
  if (batdau && ketthuc && new Date(ketthuc) <= new Date(batdau)) {
    errors.push({ field, message: 'Thời điểm kết thúc phải sau thời điểm bắt đầu' });
  }
}

function validateKdlVoucher(body = {}) {
  const errors = [];
  const mgg_kdl_ten = reqStr(body.mgg_kdl_ten, 'mgg_kdl_ten', 'Tên mã giảm giá', 100, errors);
  const mgg_kdl_mota = optStr(body.mgg_kdl_mota, 'mgg_kdl_mota', 'Mô tả', 2000, errors);
  const mgg_kdl_hinhanh = optStr(body.mgg_kdl_hinhanh, 'mgg_kdl_hinhanh', 'Ảnh voucher', 500, errors);
  const mgg_kdl_thoigianbatdau = reqDateTime(body.mgg_kdl_thoigianbatdau, 'mgg_kdl_thoigianbatdau', 'Thời điểm bắt đầu', errors);
  const mgg_kdl_thoigianketthuc = reqDateTime(body.mgg_kdl_thoigianketthuc, 'mgg_kdl_thoigianketthuc', 'Thời điểm kết thúc', errors);
  const mgg_kdl_soluongconlai = reqInt(body.mgg_kdl_soluongconlai, 'mgg_kdl_soluongconlai', 'Số lượng còn lại', errors);
  const mgg_kdl_phantram = reqPercent(body.mgg_kdl_phantram, 'mgg_kdl_phantram', 'Phần trăm giảm', errors);
  const mgg_kdl_sotiengiamtoidamoilan = optMoney(
    body.mgg_kdl_sotiengiamtoidamoilan,
    'mgg_kdl_sotiengiamtoidamoilan',
    'Số tiền giảm tối đa mỗi lần',
    errors
  );
  const mgg_kdl_trangthai = parseOptionalBoolean(body.mgg_kdl_trangthai);
  if (mgg_kdl_trangthai === null) {
    errors.push({ field: 'mgg_kdl_trangthai', message: 'Trạng thái bật/tắt không hợp lệ' });
  }
  validateTimes(mgg_kdl_thoigianbatdau, mgg_kdl_thoigianketthuc, 'mgg_kdl_thoigianketthuc', errors);
  throwIfErrors(errors);
  return {
    mgg_kdl_ten,
    mgg_kdl_mota,
    mgg_kdl_hinhanh,
    mgg_kdl_thoigianbatdau,
    mgg_kdl_thoigianketthuc,
    mgg_kdl_soluongconlai,
    mgg_kdl_phantram,
    mgg_kdl_sotiengiamtoidamoilan,
    mgg_kdl_trangthai,
    ...(parseOptionalBoolean(body.remove_hinhanh) === true ? { remove_hinhanh: true } : {}),
  };
}

function validateSanVoucher(body = {}) {
  const errors = [];
  const mgg_san_ten = reqStr(body.mgg_san_ten, 'mgg_san_ten', 'Tên mã giảm giá', 100, errors);
  const mgg_san_mota = reqStr(body.mgg_san_mota, 'mgg_san_mota', 'Mô tả', 2000, errors);
  const mgg_san_hinhanh = optStr(body.mgg_san_hinhanh, 'mgg_san_hinhanh', 'Ảnh voucher', 500, errors);
  const mgg_san_video = optStr(body.mgg_san_video, 'mgg_san_video', 'Video voucher', 500, errors);
  const mgg_san_thoidiembatdau = reqDateTime(body.mgg_san_thoidiembatdau, 'mgg_san_thoidiembatdau', 'Thời điểm bắt đầu', errors);
  const mgg_san_thoidiemketthuc = reqDateTime(body.mgg_san_thoidiemketthuc, 'mgg_san_thoidiemketthuc', 'Thời điểm kết thúc', errors);
  const mgg_san_soluongconlai = reqInt(body.mgg_san_soluongconlai, 'mgg_san_soluongconlai', 'Số lượng còn lại', errors);
  const mgg_san_phantramgiam = reqPercent(body.mgg_san_phantramgiam, 'mgg_san_phantramgiam', 'Phần trăm giảm', errors);
  const mgg_san_giatridontoithieu = optMoney(
    body.mgg_san_giatridontoithieu,
    'mgg_san_giatridontoithieu',
    'Giá trị đơn tối thiểu',
    errors
  );
  const mgg_san_trangthai = parseOptionalBoolean(body.mgg_san_trangthai);
  if (mgg_san_trangthai === null) {
    errors.push({ field: 'mgg_san_trangthai', message: 'Trạng thái bật/tắt không hợp lệ' });
  }
  validateTimes(mgg_san_thoidiembatdau, mgg_san_thoidiemketthuc, 'mgg_san_thoidiemketthuc', errors);
  throwIfErrors(errors);
  return {
    mgg_san_ten,
    mgg_san_mota,
    mgg_san_hinhanh,
    mgg_san_video,
    mgg_san_thoidiembatdau,
    mgg_san_thoidiemketthuc,
    mgg_san_soluongconlai,
    mgg_san_phantramgiam,
    mgg_san_giatridontoithieu,
    mgg_san_trangthai,
    thong_bao_toan_san: parseOptionalBoolean(body.thong_bao_toan_san) === true,
    ...(parseOptionalBoolean(body.remove_hinhanh) === true ? { remove_hinhanh: true } : {}),
    ...(parseOptionalBoolean(body.remove_video) === true ? { remove_video: true } : {}),
  };
}

module.exports = { validateKdlVoucher, validateSanVoucher };
