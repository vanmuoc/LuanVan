const read = require('../../models/common/reviewReadModel');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const { decodeEntitySlug, encodeEntitySlug } = require('../../shared/utils/slugToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');
const { maskName } = require('./reviewService');

const TYPES = new Set(['khu-du-lich', 'dich-vu', 'diem-tham-quan']);
const notFound = () => new AppError(ERROR_CODES.NOT_FOUND, 404, 'Đường dẫn đánh giá không hợp lệ hoặc không tồn tại');

function mapItem(row) {
  return {
    ten_khach: maskName(row.kh_ten),
    sao: row.sao,
    noidung: row.noidung,
    hinhanh: row.hinhanh,
    video: row.video,
    thoidiem: row.thoidiem,
    loai: row.loai || null,
    doi_tuong_ten: row.doi_tuong_ten || null,
    phan_hoi: row.noidungphanhoi ? { noidung: row.noidungphanhoi, thoidiem: row.thoidiemphanhoi } : null,
  };
}

function mapSummary(row) {
  return {
    diem_trung_binh: Number(row?.diem_trung_binh || 0),
    so_danh_gia: Number(row?.so_danh_gia || 0),
    phan_bo: {
      1: Number(row?.sao_1 || 0),
      2: Number(row?.sao_2 || 0),
      3: Number(row?.sao_3 || 0),
      4: Number(row?.sao_4 || 0),
      5: Number(row?.sao_5 || 0),
    },
  };
}

/**
 * [Public] Đọc đánh giá công khai theo loại + slug (KHÔNG lộ *_ma):
 * khu-du-lich trả gộp cả 3 bảng, dich-vu/diem-tham-quan trả đúng bảng tương ứng.
 */
async function listPublic(type, slug, query = {}) {
  if (!TYPES.has(type)) throw notFound();
  const ma = decodeEntitySlug(slug);
  const { page, pageSize, limit, offset } = parsePageParams(query);
  if (type === 'khu-du-lich') {
    const entity = await read.findKdlEntity(ma);
    if (!entity) throw notFound();
    const items = await read.listPublicKdl(ma, limit, offset);
    const total = await read.countPublicKdl(ma);
    return {
      loai: type,
      ten: entity.kdl_ten,
      kdl: { slug: encodeEntitySlug(entity.kdl_ten, entity.kdl_ma), ten: entity.kdl_ten },
      ...mapSummary(await read.summaryKdl(ma)),
      items: items.map(mapItem),
      meta: buildMeta(page, pageSize, total),
    };
  }
  const entity = type === 'dich-vu' ? await read.findDvEntity(ma) : await read.findDtqEntity(ma);
  if (!entity) throw notFound();
  const ten = type === 'dich-vu' ? entity.dvkdl_ten : entity.dtq_ten;
  const items = type === 'dich-vu' ? await read.listPublicDv(ma, limit, offset) : await read.listPublicDtq(ma, limit, offset);
  const total = type === 'dich-vu' ? await read.countPublicDv(ma) : await read.countPublicDtq(ma);
  const summary = type === 'dich-vu' ? await read.summaryDv(ma) : await read.summaryDtq(ma);
  return {
    loai: type,
    ten,
    kdl: { slug: encodeEntitySlug(entity.kdl_ten, entity.kdl_ma), ten: entity.kdl_ten },
    ...mapSummary(summary),
    items: items.map(mapItem),
    meta: buildMeta(page, pageSize, total),
  };
}

module.exports = { listPublic };
