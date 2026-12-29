const kdlModel = require('../../models/common/publicKdlExploreModel');
const dvModel = require('../../models/common/publicExploreModel');
const dtqModel = require('../../models/common/publicDtqExploreModel');
const album = require('./publicAlbumService');
const { decodeEntitySlug, encodeEntitySlug } = require('../../shared/utils/slugToken');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const KDL_NOT_FOUND = 'Không tìm thấy khu du lịch';

const clean = (value) => (value == null ? '' : String(value).trim());

function invalid(field, message) {
  return new AppError(ERROR_CODES.VALIDATION_ERROR, 422, message, [{ field, message }]);
}

function parsePrice(raw, field) {
  const value = clean(raw);
  if (!value) return null;
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(value)) {
    throw invalid(field, `${field} phải là số tiền không âm (tối đa 2 chữ số thập phân)`);
  }
  return value;
}

function parseNgay(raw) {
  const value = clean(raw);
  if (!value) return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw invalid('ngay', 'Tham số ngay phải có định dạng YYYY-MM-DD hợp lệ');
  }
  return value;
}

function kdlSlug(row) {
  return encodeEntitySlug(row.kdl_ten, row.kdl_ma);
}

function decorateKdl(row) {
  return { ...row, kdl_slug: kdlSlug(row) };
}

function decorateDichVu(row) {
  return { ...row, kdl_slug: kdlSlug(row), dvkdl_slug: encodeEntitySlug(row.dvkdl_ten, row.dvkdl_ma) };
}

function decorateDiemThamQuan(row) {
  return { ...row, kdl_slug: kdlSlug(row), dtq_slug: encodeEntitySlug(row.dtq_ten, row.dtq_ma) };
}

async function productFilters(kind, query) {
  const filters = {
    q: clean(query.q),
    th_ma: clean(query.th_ma) || null,
    xa_ma: clean(query.xa_ma) || null,
    sort: clean(query.sort),
    gia_tu: parsePrice(query.gia_tu, 'gia_tu'),
    gia_den: parsePrice(query.gia_den, 'gia_den'),
    ngay: parseNgay(query.ngay),
    ndv_ids: null,
  };
  if (filters.gia_tu && filters.gia_den && Number(filters.gia_tu) > Number(filters.gia_den)) {
    throw invalid('gia_den', 'Giá đến phải lớn hơn hoặc bằng giá từ');
  }
  if (query.kdl_slug) filters.kdl_ma = decodeEntitySlug(clean(query.kdl_slug));
  if (query.ndv_ma) {
    const list = await dtqModel.listNganhWithDescendants(clean(query.ndv_ma));
    filters.ndv_ids = list.map((row) => row.ndv_ma);
    if (filters.ndv_ids.length === 0) filters.ndv_ids = ['__NONE__'];
  }
  if (kind === 'dich-vu') {
    filters.dmdvkdl_ma = clean(query.dmdvkdl_ma) || null;
    filters.loai_ma = clean(query.loai_ma) || null;
  } else {
    filters.dmdtq_ma = clean(query.dmdtq_ma) || null;
    filters.loai_ma = clean(query.loai_ma) || null;
  }
  filters.kdv_ma = clean(query.kdv_ma) || null;
  filters.kgpvkdl_ma = clean(query.kgpvkdl_ma) || null;
  return filters;
}

async function getHome() {
  const [topKdl, popularDv, popularDtq, pins] = await Promise.all([
    kdlModel.listKdl({ sort: 'danh_gia' }, 6, 0),
    dvModel.listDichVu({ sort: 'pho_bien' }, 8, 0),
    dtqModel.listDiemThamQuan({ sort: 'pho_bien' }, 8, 0),
    kdlModel.mapPins(),
  ]);
  const [dichVu, diemThamQuan] = await Promise.all([
    album.attachDichVu(popularDv.map(decorateDichVu)),
    album.attachDiemThamQuan(popularDtq.map(decorateDiemThamQuan)),
  ]);
  return {
    top_kdl: topKdl.map(decorateKdl),
    popular_dich_vu: dichVu,
    popular_dtq: diemThamQuan,
    map_pins: pins.map(decorateKdl),
  };
}

async function pageResult(filters, query, loader, counter) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const [items, total] = await Promise.all([loader(filters, limit, offset), counter(filters)]);
  return { items, meta: buildMeta(page, pageSize, total) };
}

async function listKhuDuLich(query = {}) {
  const filters = {
    q: clean(query.q),
    th_ma: clean(query.th_ma) || null,
    xa_ma: clean(query.xa_ma) || null,
    sort: clean(query.sort),
  };
  const data = await pageResult(filters, query, kdlModel.listKdl, kdlModel.countKdl);
  return { ...data, items: data.items.map(decorateKdl) };
}

async function listDichVu(query = {}) {
  const filters = await productFilters('dich-vu', query);
  const data = await pageResult(filters, query, dvModel.listDichVu, dvModel.countDichVu);
  return { ...data, items: await album.attachDichVu(data.items.map(decorateDichVu)) };
}

async function listDiemThamQuan(query = {}) {
  const filters = await productFilters('diem-tham-quan', query);
  const data = await pageResult(filters, query, dtqModel.listDiemThamQuan, dtqModel.countDiemThamQuan);
  return { ...data, items: await album.attachDiemThamQuan(data.items.map(decorateDiemThamQuan)) };
}

async function getKdlSanPham(slug, query = {}) {
  const kdlMa = decodeEntitySlug(clean(slug));
  const khuDuLich = await kdlModel.findKdl(kdlMa);
  if (!khuDuLich) throw new AppError(ERROR_CODES.NOT_FOUND, 404, KDL_NOT_FOUND);
  const [khudichvu, danhMucDv, danhMucDtq, khungGio] = await Promise.all([
    kdlModel.listKhudichvu(kdlMa), kdlModel.listDanhMucDv(kdlMa),
    kdlModel.listDanhMucDtq(kdlMa), kdlModel.listKhungGio(kdlMa),
  ]);
  const base = await productFilters('dich-vu', query);
  base.kdl_ma = kdlMa;
  const dvFilters = { ...base, loai_ma: clean(query.ldvkql_ma) || null };
  const dtqFilters = { ...base, loai_ma: clean(query.ldtq_ma) || null };
  const paged = Boolean(query.page || query.pageSize || query.loai);
  const { page, pageSize, limit, offset } = paged ? parsePageParams(query) : { page: 1, pageSize: 100, limit: 100, offset: 0 };
  const loai = query.loai === 'dich-vu' || query.loai === 'diem-tham-quan' ? query.loai : 'tat-ca';
  const [dichVu, diemThamQuan, totalDv, totalDtq] = await Promise.all([
    loai === 'diem-tham-quan' ? [] : dvModel.listDichVu(dvFilters, limit, offset),
    loai === 'dich-vu' ? [] : dtqModel.listDiemThamQuan(dtqFilters, limit, offset),
    paged ? dvModel.countDichVu(dvFilters) : null,
    paged ? dtqModel.countDiemThamQuan(dtqFilters) : null,
  ]);
  const [dvItems, dtqItems] = await Promise.all([
    album.attachDichVu(dichVu.map(decorateDichVu)),
    album.attachDiemThamQuan(diemThamQuan.map(decorateDiemThamQuan)),
  ]);
  const out = {
    khu_du_lich: decorateKdl(khuDuLich), khudichvu, danh_muc_dich_vu: danhMucDv,
    danh_muc_diem_tham_quan: danhMucDtq, khung_gio: khungGio, dich_vu: dvItems, diem_tham_quan: dtqItems,
  };
  if (paged) {
    out.so_luong = { dich_vu: totalDv, diem_tham_quan: totalDtq };
    const total = loai === 'dich-vu' ? totalDv : loai === 'diem-tham-quan' ? totalDtq : Math.max(totalDv, totalDtq);
    out.meta = buildMeta(page, pageSize, total);
  }
  return out;
}

module.exports = { getHome, listKhuDuLich, listDichVu, listDiemThamQuan, getKdlSanPham };
