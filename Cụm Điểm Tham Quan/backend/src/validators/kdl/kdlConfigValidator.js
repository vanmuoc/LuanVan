const { throwIfErrors, reqStr, optStr, parseOptionalBoolean } = require('../common/rules');

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
const PERCENT_RE = /^\d{1,3}(\.\d{1,2})?$/;
const LOAI_DE_XUAT = Object.freeze(['NGANH_DV', 'LOAI_DV', 'LOAI_DTQ', 'DOI_TUONG_VE']);

function validateKhuDichVu(body = {}) {
  const errors = [];
  const kdv_ten = reqStr(body.kdv_ten, 'kdv_ten', 'Tên khu dịch vụ', 100, errors);
  const kdv_mota = optStr(body.kdv_mota, 'kdv_mota', 'Mô tả', 2000, errors);
  throwIfErrors(errors);
  return { kdv_ten, kdv_mota };
}

function validateDanhMucDv(body = {}) {
  const errors = [];
  const dmdvkdl_ten = reqStr(body.dmdvkdl_ten, 'dmdvkdl_ten', 'Tên danh mục dịch vụ', 100, errors);
  const dmdvkdl_mota = optStr(body.dmdvkdl_mota, 'dmdvkdl_mota', 'Mô tả', 2000, errors);
  const dmdvkdl_icon = optStr(body.dmdvkdl_icon, 'dmdvkdl_icon', 'Icon danh mục', 2000, errors);
  throwIfErrors(errors);
  return { dmdvkdl_ten, dmdvkdl_mota, dmdvkdl_icon };
}

function validateDanhMucDtq(body = {}) {
  const errors = [];
  const dmdtq_ten = reqStr(body.dmdtq_ten, 'dmdtq_ten', 'Tên danh mục điểm tham quan', 100, errors);
  const dmdtq_mota = optStr(body.dmdtq_mota, 'dmdtq_mota', 'Mô tả', 2000, errors);
  const dmdtq_icon = optStr(body.dmdtq_icon, 'dmdtq_icon', 'Icon danh mục', 2000, errors);
  throwIfErrors(errors);
  return { dmdtq_ten, dmdtq_mota, dmdtq_icon };
}

function normalizeTime(val) {
  const s = String(val ?? '').trim();
  if (!TIME_RE.test(s)) return null;
  return s.length === 5 ? `${s}:00` : s;
}

function parseShiftCore(body = {}, errors = [], fieldPrefix = '') {
  const f = (name) => (fieldPrefix ? `${fieldPrefix}.${name}` : name);
  const kgpvkdl_ten = reqStr(body.kgpvkdl_ten, f('kgpvkdl_ten'), 'Tên khung giờ', 100, errors);
  const kgpvkdl_batdau = normalizeTime(body.kgpvkdl_batdau);
  const kgpvkdl_ketthuc = normalizeTime(body.kgpvkdl_ketthuc);
  if (!kgpvkdl_batdau) {
    errors.push({ field: f('kgpvkdl_batdau'), message: 'Giờ bắt đầu phải có định dạng HH:mm' });
  }
  if (!kgpvkdl_ketthuc) {
    errors.push({ field: f('kgpvkdl_ketthuc'), message: 'Giờ kết thúc phải có định dạng HH:mm' });
  }
  if (kgpvkdl_batdau && kgpvkdl_ketthuc && kgpvkdl_ketthuc <= kgpvkdl_batdau) {
    errors.push({
      field: f('kgpvkdl_ketthuc'),
      message: 'Giờ kết thúc phải lớn hơn giờ bắt đầu trong cùng một ngày',
    });
  }
  const kgpvkdl_mota = optStr(body.kgpvkdl_mota, f('kgpvkdl_mota'), 'Mô tả', 2000, errors);
  const parsed = parseOptionalBoolean(body.kgpvkdl_trangthai);
  const kgpvkdl_trangthai = parsed === null ? true : parsed;
  return { kgpvkdl_ten, kgpvkdl_batdau, kgpvkdl_ketthuc, kgpvkdl_mota, kgpvkdl_trangthai };
}

function validateKhungGio(body = {}) {
  const errors = [];
  const core = parseShiftCore(body, errors);
  throwIfErrors(errors);
  return core;
}

function validateCreateKhungGio(body = {}) {
  const errors = [];
  const core = parseShiftCore(body, errors);
  let dvkdl_ma = optStr(body.dvkdl_ma, 'dvkdl_ma', 'Dịch vụ áp dụng', 50, errors);
  let dtq_ma = optStr(body.dtq_ma, 'dtq_ma', 'Điểm tham quan áp dụng', 50, errors);
  const loai = String(body.loai ?? '').trim();
  const spMa = optStr(body.san_pham_ma, 'san_pham_ma', 'Sản phẩm áp dụng', 50, errors);
  if (!dvkdl_ma && !dtq_ma && spMa) {
    if (loai === 'dich-vu' || loai === 'dv') dvkdl_ma = spMa;
    else if (loai === 'diem-tham-quan' || loai === 'dtq') dtq_ma = spMa;
  }
  if ((dvkdl_ma && dtq_ma) || (!dvkdl_ma && !dtq_ma)) {
    errors.push({
      field: 'san_pham_ma',
      message: 'Vui lòng chọn đúng 1 dịch vụ hoặc 1 điểm tham quan áp dụng khung giờ',
    });
  }
  throwIfErrors(errors);
  return { ...core, dvkdl_ma: dvkdl_ma || null, dtq_ma: dtq_ma || null };
}

function validatePhiHuy(body = {}) {
  const errors = [];
  const pphd_kdl_ten = reqStr(body.pphd_kdl_ten, 'pphd_kdl_ten', 'Tên chính sách phí hủy', 100, errors);
  const pphd_kdl_mota = optStr(body.pphd_kdl_mota, 'pphd_kdl_mota', 'Mô tả', 2000, errors);

  const rawPct = String(body.pphd_kdl_phantram ?? '').trim();
  const pct = Number(rawPct);
  if (!PERCENT_RE.test(rawPct) || !Number.isFinite(pct) || pct < 0 || pct > 100) {
    errors.push({
      field: 'pphd_kdl_phantram',
      message: 'Phần trăm phí hủy phải là số từ 0 đến 100 (tối đa 2 chữ số thập phân)',
    });
  }

  let pphd_kdl_thoigiandoi = null;
  const rawGio = body.pphd_kdl_thoigiandoi;
  if (rawGio !== undefined && rawGio !== null && String(rawGio).trim() !== '') {
    const gio = Number(rawGio);
    if (!Number.isInteger(gio) || gio < 0) {
      errors.push({
        field: 'pphd_kdl_thoigiandoi',
        message: 'Số giờ ngừng cho phép hủy trước giờ nhận vé phải là số nguyên không âm',
      });
    } else {
      pphd_kdl_thoigiandoi = gio;
    }
  }

  throwIfErrors(errors);
  return { pphd_kdl_ten, pphd_kdl_mota, pphd_kdl_phantram: pct.toFixed(2), pphd_kdl_thoigiandoi };
}

function validateDeXuatDanhMuc(body = {}) {
  const errors = [];
  const loai_de_xuat = String(body.loai_de_xuat ?? '').trim();
  if (!LOAI_DE_XUAT.includes(loai_de_xuat)) {
    errors.push({ field: 'loai_de_xuat', message: 'Nhóm danh mục đề xuất không hợp lệ' });
  }
  const ten_de_xuat = reqStr(body.ten_de_xuat, 'ten_de_xuat', 'Tên danh mục đề xuất', 100, errors);
  const mo_ta = optStr(body.mo_ta, 'mo_ta', 'Mô tả / lý do đề xuất', 2000, errors);
  throwIfErrors(errors);
  return { loai_de_xuat, ten_de_xuat, mo_ta };
}

module.exports = {
  LOAI_DE_XUAT,
  normalizeTime,
  parseShiftCore,
  validateKhuDichVu,
  validateDanhMucDv,
  validateDanhMucDtq,
  validateKhungGio,
  validateCreateKhungGio,
  validatePhiHuy,
  validateDeXuatDanhMuc,
};
