const {
  throwIfErrors,
  reqStr,
  optStr,
  validateDateISO,
} = require('../common/rules');

const DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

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

function validateItinerary(body = {}) {
  const errors = [];
  const lt_ten = reqStr(body.lt_ten, 'lt_ten', 'Tên lịch trình', 100, errors);
  const lt_mota = optStr(body.lt_mota, 'lt_mota', 'Mô tả lịch trình', 2000, errors);
  throwIfErrors(errors);
  return { lt_ten, lt_mota };
}

function validateItem(body = {}) {
  const errors = [];
  const dtv_ma = reqStr(body.dtv_ma, 'dtv_ma', 'Đối tượng vé', 50, errors);
  const kgpvkdl_ma = reqStr(body.kgpvkdl_ma, 'kgpvkdl_ma', 'Khung giờ phục vụ', 50, errors);
  const thoidiemdukien = reqDateTime(body.thoidiemdukien, 'thoidiemdukien', 'Ngày giờ dự kiến', errors);
  const ghichu = optStr(body.ghichu, 'ghichu', 'Ghi chú', 500, errors);
  const soluong = Number(body.soluong);
  if (!Number.isInteger(soluong) || soluong <= 0) {
    errors.push({ field: 'soluong', message: 'Số lượng vé phải là số nguyên lớn hơn 0' });
  }
  throwIfErrors(errors);
  return { dtv_ma, kgpvkdl_ma, thoidiemdukien, soluong, ghichu };
}

/** Sửa chi tiết: đối tượng vé/khung giờ lấy từ item_token nên chỉ bắt buộc thời điểm & số lượng. */
function validateItemUpdate(body = {}) {
  const errors = [];
  const dtv_ma = optStr(body.dtv_ma, 'dtv_ma', 'Đối tượng vé', 50, errors);
  const kgpvkdl_ma = optStr(body.kgpvkdl_ma, 'kgpvkdl_ma', 'Khung giờ phục vụ', 50, errors);
  const thoidiemdukien = reqDateTime(body.thoidiemdukien, 'thoidiemdukien', 'Ngày giờ dự kiến', errors);
  const ghichu = optStr(body.ghichu, 'ghichu', 'Ghi chú', 500, errors);
  const soluong = Number(body.soluong);
  if (!Number.isInteger(soluong) || soluong <= 0) {
    errors.push({ field: 'soluong', message: 'Số lượng vé phải là số nguyên lớn hơn 0' });
  }
  throwIfErrors(errors);
  return { dtv_ma, kgpvkdl_ma, thoidiemdukien, soluong, ghichu };
}

function validateClone(body = {}) {
  const errors = [];
  const ngay_bat_dau_moi = validateDateISO(
    body.ngay_bat_dau_moi,
    'ngay_bat_dau_moi',
    'Ngày bắt đầu mới',
    true,
    errors
  );
  const lt_ten = optStr(body.lt_ten, 'lt_ten', 'Tên lịch trình mới', 100, errors);
  throwIfErrors(errors);
  return { ngay_bat_dau_moi, lt_ten };
}

module.exports = { validateItinerary, validateItem, validateItemUpdate, validateClone, reqDateTime };
