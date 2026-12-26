const { encodeEntitySlug, decodeEntitySlug } = require('../../shared/utils/slugToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function fail(status, message, code = ERROR_CODES.VALIDATION_ERROR) {
  throw new AppError(code, status, message);
}
const todayVN = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

function dateOrNull(value, label) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  if (!DATE_RE.test(raw)) fail(422, `${label} không đúng định dạng ngày`);
  return raw;
}

function tokenOrNull(value, label) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  try {
    return decodeEntitySlug(raw);
  } catch (_) {
    return fail(404, `${label} không hợp lệ`, ERROR_CODES.NOT_FOUND);
  }
}

function normalizeCodes(value) {
  const list = Array.isArray(value) ? value : [];
  const codes = [...new Set(list.map((x) => String(x || '').trim().toUpperCase()).filter(Boolean))];
  if (!codes.length) fail(422, 'Vui lòng chọn ít nhất 1 vé');
  if (codes.length > 100) fail(422, 'Mỗi lần chỉ check-in tối đa 100 vé');
  return codes;
}

function mapOrder(row) {
  return {
    hd_token: encodeEntitySlug(row.lt_ten, row.hd_kdl_ma),
    ma_doi_soat: row.hdtkdl_madoisoat,
    kh_ten: row.kh_ten,
    kh_sdt: row.kh_sdt,
    lt_ten: row.lt_ten,
    lt_ngaybatdau: row.lt_ngaybatdau,
    lt_ngayketthuc: row.lt_ngayketthuc,
    thoidiemlap: row.hd_kdl_thoidiemlap,
    trang_thai: row.trangthai || 'CHO_THANH_TOAN',
    thoidiem_trang_thai: row.thoidiem_trangthai,
    tong: {
      dich_vu: row.hdtkdl_tongtiendichvu,
      diem_tham_quan: row.hdtkdl_tongtiendiemthamquan,
      chiet_khau_dv: row.hdtkdl_tongtienchieckhaudv,
      chiet_khau_dtq: row.hdtkdl_tongtienchieckhaudtq,
      giam_kdl: row.hdtkdl_tongtiengiamkdl,
      giam_san: row.hdtkdl_tongtiengiamsan,
      phu_phi: row.hdtkdl_tongtienphuphi,
      thanh_toan: row.hdtkdl_tongtienthanhtoan,
      tien_kdl_thuc_nhan: row.hdtkdl_tienkdlthucnhan,
    },
    ve_tong: Number(row.tong_ve) || 0,
    ve_da_checkin: Number(row.da_checkin) || 0,
  };
}

function mapTicket(row) {
  return {
    ma_ve: row.ma_ve,
    loai: row.loai,
    ten: row.ten,
    slug: encodeEntitySlug(row.ten, row.ma),
    khu_ten: row.kdv_ten,
    khung_gio: row.khung_gio,
    ngay: row.ngay,
    gio: row.gio,
    dtv_ten: row.dtv_ten,
    da_checkin: Boolean(row.checkin),
    thoidiem_checkin: row.checkin,
    ghichu_checkin: row.ghichu,
  };
}

module.exports = { fail, todayVN, dateOrNull, tokenOrNull, normalizeCodes, mapOrder, mapTicket };
