const model = require('../../models/san/sanInvoiceMonitorModel');
const { encodeEntitySlug, decodeEntitySlug } = require('../../shared/utils/slugToken');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const STATUSES = new Set(['CHO_THANH_TOAN', 'DA_THANH_TOAN', 'HOAN_THANH', 'DA_HUY']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function fail(status, message) {
  throw new AppError(status === 404 ? ERROR_CODES.NOT_FOUND : ERROR_CODES.VALIDATION_ERROR, status, message);
}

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
    return fail(422, `${label} không hợp lệ`);
  }
}

const pick = (value, allowed) => (allowed.includes(value) ? value : null);

function mapInvoice(row) {
  return {
    hd_token: encodeEntitySlug(row.lt_ten, row.hd_kdl_ma),
    lt_ten: row.lt_ten,
    kh_ten: row.kh_ten,
    thoidiemlap: row.hd_kdl_thoidiemlap,
    tong_tien: row.hd_kdl_tongtienthanhtoan,
    trang_thai: row.trangthai,
    thoidiem_trang_thai: row.thoidiem_trangthai,
    so_kdl: Number(row.so_kdl) || 0,
    so_da_thanh_toan: Number(row.so_da_thanh_toan) || 0,
    so_hoan_thanh: Number(row.so_hoan_thanh) || 0,
    tong_ve: Number(row.tong_ve) || 0,
    ve_da_checkin: Number(row.ve_da_checkin) || 0,
  };
}

async function listInvoices(query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const params = [
    STATUSES.has(query.trangthai) ? query.trangthai : null,
    tokenOrNull(query.kdl_token, 'Khu du lịch'),
    dateOrNull(query.tu_ngay, 'Từ ngày'),
    dateOrNull(query.den_ngay, 'Đến ngày'),
    pick(query.phi_san, ['chua', 'da']),
    pick(query.tro_gia, ['chua', 'da']),
    String(query.q || '').trim() || null,
  ];
  const [rows, total] = await Promise.all([
    model.listInvoices(params, limit, offset),
    model.countInvoices(params),
  ]);
  return { items: rows.map(mapInvoice), meta: buildMeta(page, pageSize, total) };
}

function mapSubOrder(row, counts) {
  return {
    kdl_slug: encodeEntitySlug(row.kdl_ten, row.kdl_ma),
    kdl_ten: row.kdl_ten,
    trang_thai: row.trangthai || 'CHO_THANH_TOAN',
    ma_doi_soat: row.hdtkdl_madoisoat,
    tong_dich_vu: row.hdtkdl_tongtiendichvu,
    tong_diem_tham_quan: row.hdtkdl_tongtiendiemthamquan,
    chiet_khau_dv: row.hdtkdl_tongtienchieckhaudv,
    chiet_khau_dtq: row.hdtkdl_tongtienchieckhaudtq,
    giam_kdl: row.hdtkdl_tongtiengiamkdl,
    giam_san: row.hdtkdl_tongtiengiamsan,
    phu_phi: row.hdtkdl_tongtienphuphi,
    thanh_toan: row.hdtkdl_tongtienthanhtoan,
    tien_kdl_thuc_nhan: row.hdtkdl_tienkdlthucnhan,
    da_tat_toan_phi_san: Boolean(row.da_tat_toan),
    da_tra_tro_gia: Boolean(row.da_tra_tro_gia),
    ve_tong: counts?.tong || 0,
    ve_da_checkin: counts?.checkin || 0,
  };
}

async function invoiceDetail(hdToken) {
  const hdMa = tokenOrNull(hdToken, 'Hóa đơn');
  if (!hdMa) fail(404, 'Không tìm thấy hóa đơn');
  const invoice = await model.findInvoice(hdMa);
  if (!invoice) fail(404, 'Không tìm thấy hóa đơn');
  const [subs, tickets] = await Promise.all([
    model.listSubOrderRows(hdMa),
    model.listTicketsByLt(invoice.lt_ma),
  ]);
  const counts = new Map();
  for (const ticket of tickets) {
    const bucket = counts.get(ticket.kdl_ma) || { tong: 0, checkin: 0 };
    bucket.tong += 1;
    if (ticket.checkin) bucket.checkin += 1;
    counts.set(ticket.kdl_ma, bucket);
  }
  return {
    hd_token: encodeEntitySlug(invoice.lt_ten, invoice.hd_kdl_ma),
    lt_ten: invoice.lt_ten,
    kh_ten: invoice.kh_ten,
    thoidiemlap: invoice.hd_kdl_thoidiemlap,
    trang_thai: invoice.trangthai,
    tong_tien: invoice.hd_kdl_tongtienthanhtoan,
    tong_ve: tickets.length,
    ve_da_checkin: tickets.filter((ticket) => ticket.checkin).length,
    don_con: subs.map((row) => mapSubOrder(row, counts.get(row.kdl_ma))),
  };
}

async function listSepay(query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const khop = query.khop === '1' ? true : query.khop === '0' ? false : null;
  const params = [
    pick(String(query.loai || '').toUpperCase(), ['IN', 'OUT']),
    khop,
    dateOrNull(query.tu_ngay, 'Từ ngày'),
    dateOrNull(query.den_ngay, 'Đến ngày'),
    String(query.q || '').trim() || null,
  ];
  const [rows, total] = await Promise.all([
    model.listTransactions(params, limit, offset),
    model.countTransactions(params),
  ]);
  return {
    items: rows.map((row) => ({
      sepay_id: row.gdsp_sepay_id,
      nganhang: row.gdsp_nganhang,
      sotaikhoan: row.gdsp_sotaikhoan,
      loai: row.gdsp_loaigiaodich,
      sotien: row.gdsp_sotien,
      noidung: row.gdsp_noidung,
      madoisoat: row.gdsp_madoisoat,
      mathamchieu: row.gdsp_mathamchieu,
      thoidiemgiaodich: row.gdsp_thoidiemgiaodich,
      thoidiemnhan: row.gdsp_thoidiemnhan,
      dakhop: row.gdsp_dakhop,
      ketqua: row.gdsp_ketqua,
    })),
    meta: buildMeta(page, pageSize, total),
  };
}

async function filterOptions() {
  const rows = await model.listKdlOptions();
  return rows.map((row) => ({ kdl_slug: encodeEntitySlug(row.kdl_ten, row.kdl_ma), kdl_ten: row.kdl_ten }));
}

module.exports = { listInvoices, invoiceDetail, listSepay, filterOptions };
