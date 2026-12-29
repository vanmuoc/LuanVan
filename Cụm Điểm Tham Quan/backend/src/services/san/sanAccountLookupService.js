const model = require('../../models/san/sanAccountLookupModel');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const { encodeEntitySlug } = require('../../shared/utils/slugToken');
const { invalid } = require('../common/refundSupport');

const text = (v) => String(v || '').trim() || null;

/** Điểm đánh giá tối thiểu 0..5 (chuỗi thập phân), ngoài khoảng thì bỏ lọc. */
function rating(v) {
  const raw = String(v ?? '').trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 5 ? raw : null;
}

function mapKdl(row) {
  return {
    kdl_slug: encodeEntitySlug(row.kdl_ten, row.kdl_ma),
    kdl_ten: row.kdl_ten,
    email: row.kdl_email,
    danh_gia: row.kdl_danhgia,
    theo_doi: Number(row.kdl_theodoi || 0),
    dia_chi: row.dc_mota,
    dc_gps: row.dc_gps || null,
    xa_ten: row.xa_ten,
    tinh_ten: row.th_ten,
    so_don: Number(row.so_don || 0),
    so_su_co: Number(row.so_su_co || 0),
  };
}

function mapKh(row) {
  return {
    kh_token: encodeEntitySlug(row.kh_ten, row.kh_ma),
    kh_ten: row.kh_ten,
    sdt: row.kh_sdt,
    email: row.kh_email,
    gioi_tinh: row.kh_gioitinh,
    ngay_sinh: row.kh_ngaysinh,
    so_don: Number(row.so_don || 0),
    so_su_co: Number(row.so_su_co || 0),
  };
}

/** [SAN-11] Tra cứu Khu du lịch kèm thống kê số đơn / số sự cố (tuyệt đối không trả hash mật khẩu). */
async function listKdl(query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const params = { q: text(query.q), th_ma: text(query.th_ma), xa_ma: text(query.xa_ma), danh_gia: rating(query.danh_gia) };
  const [rows, total] = await Promise.all([
    model.listKdl(params, limit, offset),
    model.countKdl(params),
  ]);
  return { items: rows.map(mapKdl), meta: buildMeta(page, pageSize, total) };
}

/** [SAN-11] Tra cứu Khách hàng kèm thống kê số đơn / số sự cố. */
async function listKh(query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const params = { q: text(query.q) };
  const [rows, total] = await Promise.all([
    model.listKh(params, limit, offset),
    model.countKh(params),
  ]);
  return { items: rows.map(mapKh), meta: buildMeta(page, pageSize, total) };
}

/** [SAN-11] Tra cứu Khu du lịch hoặc Khách hàng theo `?loai=kdl|kh` (mặc định `kdl`). */
async function lookup(query = {}) {
  const loai = String(query.loai || 'kdl').trim().toLowerCase();
  if (loai === 'kdl') return listKdl(query);
  if (loai === 'kh') return listKh(query);
  throw invalid('Loại tra cứu phải là kdl hoặc kh', 'loai');
}

module.exports = { lookup, listKdl, listKh };
