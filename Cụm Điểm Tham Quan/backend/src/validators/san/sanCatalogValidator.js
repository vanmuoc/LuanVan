const { throwIfErrors, reqStr, optStr } = require('../common/rules');

const PERCENT_RE = /^\d{1,3}(\.\d{1,2})?$/;
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

/** Nhận `datetime-local` (giờ VN) hoặc ISO có múi giờ; trả ISO UTC; rỗng trả null (áp dụng ngay). */
function optDateTime(val, field, label, errors) {
  const s = String(val ?? '').trim();
  if (!s) return null;
  const normalized = DATETIME_RE.test(s) ? `${s.length === 16 ? `${s}:00` : s}+07:00` : s;
  const ms = Date.parse(normalized);
  if (!Number.isFinite(ms)) {
    errors.push({ field, message: `${label} không đúng định dạng thời gian` });
    return null;
  }
  return new Date(ms).toISOString();
}

function validateDoiTuongVe(body = {}) {
  const errors = [];
  const dtv_ten = reqStr(body.dtv_ten, 'dtv_ten', 'Tên đối tượng vé', 100, errors);
  const dtv_mota = optStr(body.dtv_mota, 'dtv_mota', 'Mô tả', 255, errors);
  throwIfErrors(errors);
  return { dtv_ten, dtv_mota };
}

function validateNganHang(body = {}) {
  const errors = [];
  const nhg_ten = reqStr(body.nhg_ten, 'nhg_ten', 'Tên ngân hàng', 100, errors);
  const nhg_logo = optStr(body.nhg_logo, 'nhg_logo', 'Logo ngân hàng', 2000, errors);
  const nhg_bin = String(body.nhg_bin ?? '').trim();
  if (nhg_bin && !/^\d{4,10}$/.test(nhg_bin)) {
    errors.push({ field: 'nhg_bin', message: 'Mã BIN ngân hàng chỉ gồm 4 đến 10 chữ số' });
  }
  throwIfErrors(errors);
  return { nhg_ten, nhg_logo, nhg_bin: nhg_bin || null };
}

function validateLoaiDichVu(body = {}) {
  const errors = [];
  const ldvkql_ten = reqStr(body.ldvkql_ten, 'ldvkql_ten', 'Tên loại dịch vụ', 100, errors);
  const ldvkql_mota = optStr(body.ldvkql_mota, 'ldvkql_mota', 'Mô tả', 2000, errors);
  const ldvkql_icon = optStr(body.ldvkql_icon, 'ldvkql_icon', 'Icon loại dịch vụ', 2000, errors);
  throwIfErrors(errors);
  return { ldvkql_ten, ldvkql_mota, ldvkql_icon };
}

function validateLoaiDiemThamQuan(body = {}) {
  const errors = [];
  const ldtq_ten = reqStr(body.ldtq_ten, 'ldtq_ten', 'Tên loại điểm tham quan', 100, errors);
  const ldtq_mota = optStr(body.ldtq_mota, 'ldtq_mota', 'Mô tả', 2000, errors);
  const ldtq_icon = optStr(body.ldtq_icon, 'ldtq_icon', 'Icon loại điểm tham quan', 2000, errors);
  throwIfErrors(errors);
  return { ldtq_ten, ldtq_mota, ldtq_icon };
}

function validateNganhDichVu(body = {}) {
  const errors = [];
  const ndv_ten = reqStr(body.ndv_ten, 'ndv_ten', 'Tên ngành dịch vụ', 100, errors);
  const ndv_mota = optStr(body.ndv_mota, 'ndv_mota', 'Mô tả', 2000, errors);
  const ndv_icon = optStr(body.ndv_icon, 'ndv_icon', 'Icon ngành dịch vụ', 2000, errors);
  const ndv_ma_cha = optStr(body.ndv_ma_cha, 'ndv_ma_cha', 'Ngành dịch vụ cha', 50, errors);
  throwIfErrors(errors);
  return { ndv_ten, ndv_mota, ndv_icon, ndv_ma_cha };
}

function validateChietKhau(body = {}) {
  const errors = [];
  const raw = String(body.pcks_phantram ?? '').trim();
  const num = Number(raw);
  if (!PERCENT_RE.test(raw) || !Number.isFinite(num) || num < 0 || num > 100) {
    errors.push({
      field: 'pcks_phantram',
      message: 'Phần trăm chiết khấu phải là số từ 0 đến 100 (tối đa 2 chữ số thập phân)',
    });
  }
  const pcks_thoidiem = optDateTime(body.pcks_thoidiem, 'pcks_thoidiem', 'Thời điểm áp dụng', errors);
  throwIfErrors(errors);
  return { pcks_phantram: num.toFixed(2), pcks_thoidiem };
}

/** Đọc `?tai_thoi_diem=` khi xem biểu phí theo thời điểm; rỗng → null (xem tại NOW()). */
function parseAsOfQuery(raw) {
  const errors = [];
  const iso = optDateTime(raw, 'tai_thoi_diem', 'Thời điểm xem', errors);
  throwIfErrors(errors);
  return iso;
}

module.exports = {
  parseAsOfQuery,
  validateDoiTuongVe,
  validateNganHang,
  validateLoaiDichVu,
  validateLoaiDiemThamQuan,
  validateNganhDichVu,
  validateChietKhau,
};
