const { throwIfErrors, reqStr, optStr, validateDateISO } = require('../common/rules');
const { buildDateRange } = require('../../shared/utils/dateRange');
const { parseShiftCore } = require('./kdlConfigValidator');

const MONEY_RE = /^\d{1,12}(\.\d{1,2})?$/;

function reqId(val, field, label, errors) {
  return reqStr(val, field, label, 50, errors);
}

function posInt(val, field, label, errors) {
  const raw = String(val ?? '').trim();
  const num = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(num) || num < 1) {
    errors.push({ field, message: `${label} phải là số nguyên dương` });
    return null;
  }
  return num;
}

function nonNegInt(val, field, label, errors, fallback = null) {
  if (val === undefined || val === null || String(val).trim() === '') return fallback;
  const raw = String(val).trim();
  const num = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(num) || num < 0) {
    errors.push({ field, message: `${label} phải là số nguyên không âm` });
    return null;
  }
  return num;
}

function parseIdList(val, field, label, errors) {
  let raw = [];
  if (Array.isArray(val)) raw = val;
  else if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        raw = Array.isArray(parsed) ? parsed : [trimmed];
      } catch {
        raw = [trimmed];
      }
    } else if (trimmed) {
      raw = [trimmed];
    }
  }
  const ids = [...new Set(raw.map((x) => String(x ?? '').trim()).filter(Boolean))];
  if (!ids.length) errors.push({ field, message: `Vui lòng chọn ít nhất 1 ${label.toLowerCase()}` });
  if (ids.some((id) => id.length > 50)) errors.push({ field, message: `${label} không hợp lệ` });
  return ids;
}

function parseInlineShifts(val, errors) {
  let raw = [];
  if (Array.isArray(val)) raw = val;
  else if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed) {
      try {
        const parsed = JSON.parse(trimmed);
        raw = Array.isArray(parsed) ? parsed : [];
      } catch {
        errors.push({ field: 'khung_gio', message: 'Danh sách khung giờ phục vụ không hợp lệ' });
        return [];
      }
    }
  }
  if (!raw.length) {
    errors.push({ field: 'khung_gio', message: 'Vui lòng cấu hình ít nhất 1 khung giờ phục vụ' });
    return [];
  }
  if (raw.length > 20) {
    errors.push({ field: 'khung_gio', message: 'Chỉ được cấu hình tối đa 20 khung giờ phục vụ' });
  }
  const seenIds = new Set();
  const list = raw.map((item, idx) => {
    const obj = item && typeof item === 'object' ? item : {};
    const prefix = `khung_gio[${idx}]`;
    const core = parseShiftCore(obj, errors, prefix);
    const kgpvkdl_ma = optStr(obj.kgpvkdl_ma, `${prefix}.kgpvkdl_ma`, 'Mã khung giờ', 50, errors);
    const temp_id = optStr(obj.temp_id, `${prefix}.temp_id`, 'Định danh tạm khung giờ', 80, errors);
    if (kgpvkdl_ma) {
      if (seenIds.has(kgpvkdl_ma)) {
        errors.push({ field: `${prefix}.kgpvkdl_ma`, message: 'Trùng mã khung giờ trong cùng danh sách' });
      }
      seenIds.add(kgpvkdl_ma);
    }
    return { kgpvkdl_ma: kgpvkdl_ma || null, temp_id: temp_id || null, ...core };
  });
  if (list.length > 0 && !list.some((s) => s.kgpvkdl_trangthai === true)) {
    errors.push({ field: 'khung_gio', message: 'Sản phẩm phải có ít nhất 1 khung giờ đang hoạt động' });
  }
  return list;
}

function moneyStr(val, field, label, errors) {
  const raw = String(val ?? '').trim();
  if (!MONEY_RE.test(raw)) {
    errors.push({ field, message: `${label} phải là số không âm (tối đa 2 chữ số thập phân)` });
    return null;
  }
  return Number(raw).toFixed(2);
}

function validateDichVu(body = {}) {
  const errors = [];
  const dvkdl_ten = reqStr(body.dvkdl_ten, 'dvkdl_ten', 'Tên dịch vụ', 100, errors);
  const dvkdl_mota = optStr(body.dvkdl_mota, 'dvkdl_mota', 'Mô tả', 2000, errors);
  const dvkdl_sovetoidatrongngay = posInt(
    body.dvkdl_sovetoidatrongngay,
    'dvkdl_sovetoidatrongngay',
    'Số vé tối đa trong ngày',
    errors
  );
  const dmdvkdl_ma = reqId(body.dmdvkdl_ma, 'dmdvkdl_ma', 'Danh mục dịch vụ', errors);
  const ndv_ma = reqId(body.ndv_ma, 'ndv_ma', 'Ngành dịch vụ', errors);
  const ldvkql_ma = optStr(body.ldvkql_ma, 'ldvkql_ma', 'Loại dịch vụ', 50, errors);
  const kdv_ma = parseIdList(body.kdv_ma, 'kdv_ma', 'Khu dịch vụ', errors);
  const khung_gio = parseInlineShifts(body.khung_gio, errors);
  throwIfErrors(errors);
  return { dvkdl_ten, dvkdl_mota, dvkdl_sovetoidatrongngay, dmdvkdl_ma, ldvkql_ma, ndv_ma, kdv_ma, khung_gio };
}

function validateDiemThamQuan(body = {}) {
  const errors = [];
  const dtq_ten = reqStr(body.dtq_ten, 'dtq_ten', 'Tên điểm tham quan', 100, errors);
  const dtq_mota = optStr(body.dtq_mota, 'dtq_mota', 'Mô tả', 2000, errors);
  const dtq_sovetoidatrongngay = posInt(
    body.dtq_sovetoidatrongngay,
    'dtq_sovetoidatrongngay',
    'Số vé tối đa trong ngày',
    errors
  );
  const dmdtq_ma = reqId(body.dmdtq_ma, 'dmdtq_ma', 'Danh mục điểm tham quan', errors);
  const kdv_ma = reqId(body.kdv_ma, 'kdv_ma', 'Khu dịch vụ', errors);
  const ldtq_ma = reqId(body.ldtq_ma, 'ldtq_ma', 'Loại điểm tham quan', errors);
  const ndv_ma = reqId(body.ndv_ma, 'ndv_ma', 'Ngành dịch vụ', errors);
  const khung_gio = parseInlineShifts(body.khung_gio, errors);
  throwIfErrors(errors);
  return { dtq_ten, dtq_mota, dtq_sovetoidatrongngay, dmdtq_ma, kdv_ma, ldtq_ma, ndv_ma, khung_gio };
}

function validateKhungGioAssignment(body = {}) {
  const errors = [];
  const khung_gio = parseInlineShifts(body.khung_gio, errors);
  throwIfErrors(errors);
  return { khung_gio };
}

function validateSoVeToiDa(body = {}) {
  const errors = [];
  const raw = body.sovetoida ?? body.dvkdl_sovetoidatrongngay ?? body.dtq_sovetoidatrongngay;
  const sovetoida = posInt(raw, 'sovetoida', 'Số vé tối đa trong ngày', errors);
  throwIfErrors(errors);
  return { sovetoida };
}

function validateGia(body = {}) {
  const errors = [];
  const dtv_ma = reqId(body.dtv_ma, 'dtv_ma', 'Đối tượng vé', errors);
  const kgpvkdl_ma = reqId(body.kgpvkdl_ma, 'kgpvkdl_ma', 'Khung giờ phục vụ', errors);
  const gia = moneyStr(body.gia ?? body.gdvkdl_gia ?? body.gtq_gia, 'gia', 'Mức giá', errors);
  throwIfErrors(errors);
  return { dtv_ma, kgpvkdl_ma, gia };
}

function validateTonNgay(body = {}) {
  const errors = [];
  const dtv_ma = reqId(body.dtv_ma, 'dtv_ma', 'Đối tượng vé', errors);
  const kgpvkdl_ma = reqId(body.kgpvkdl_ma, 'kgpvkdl_ma', 'Khung giờ phục vụ', errors);
  const tu_ngay = validateDateISO(body.tu_ngay, 'tu_ngay', 'Ngày bắt đầu', true, errors);
  const den_ngay = validateDateISO(body.den_ngay, 'den_ngay', 'Ngày kết thúc', true, errors);
  const soluongton = nonNegInt(body.soluongton, 'soluongton', 'Số lượng tồn', errors);
  const sovetoida = nonNegInt(body.sovetoida, 'sovetoida', 'Số vé tối đa mỗi ngày', errors);
  if (!errors.length) buildDateRange(tu_ngay, den_ngay, 90);
  throwIfErrors(errors);
  return { dtv_ma, kgpvkdl_ma, tu_ngay, den_ngay, soluongton, sovetoida };
}

function normalizeItems(val, kind, errors) {
  const list = Array.isArray(val) ? val : [];
  return list
    .map((item) => {
      const obj = typeof item === 'string' ? { link: item } : item || {};
      const link = String(obj.link ?? '').trim();
      if (!link) {
        errors.push({ field: kind === 'anh' ? 'hinh_anh' : 'video', message: 'Đường dẫn media không được để trống' });
        return null;
      }
      if (link.length > 2000) {
        errors.push({ field: kind === 'anh' ? 'hinh_anh' : 'video', message: 'Đường dẫn media quá dài' });
        return null;
      }
      if (kind === 'anh') return { link, mota: String(obj.mota ?? '').trim().slice(0, 2000) || null };
      return { ten: (String(obj.ten ?? '').trim() || 'Video giới thiệu').slice(0, 100), link };
    })
    .filter(Boolean);
}

function validateMedia(body = {}) {
  const errors = [];
  const hinh_anh = normalizeItems(body.hinh_anh ?? body.anh, 'anh', errors);
  const video = normalizeItems(body.video, 'video', errors);
  if (!hinh_anh.length && !video.length) {
    errors.push({ field: 'media', message: 'Vui lòng chọn ít nhất 1 ảnh hoặc video để tải lên' });
  }
  if (hinh_anh.length > 20) errors.push({ field: 'hinh_anh', message: 'Chỉ được thêm tối đa 20 ảnh mỗi lần' });
  if (video.length > 10) errors.push({ field: 'video', message: 'Chỉ được thêm tối đa 10 video mỗi lần' });
  throwIfErrors(errors);
  return { hinh_anh, video };
}

module.exports = {
  validateDichVu,
  validateDiemThamQuan,
  validateKhungGioAssignment,
  validateSoVeToiDa,
  validateGia,
  validateTonNgay,
  validateMedia,
};
