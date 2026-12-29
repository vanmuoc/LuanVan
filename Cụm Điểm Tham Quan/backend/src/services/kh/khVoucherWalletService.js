const model = require('../../models/kh/khVoucherWalletModel');
const { decodeEntitySlug, encodeEntitySlug } = require('../../shared/utils/slugToken');
const { withTransaction } = require('../../shared/utils/tx');
const { notifyKh } = require('../../shared/services/notificationService');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');

const KINDS = {
  san: {
    label: 'mã giảm giá Sàn',
    find: 'findActiveSan',
    save: 'saveSan',
    unsave: 'unsaveSan',
    invalid: 'listInvalidSan',
    removeInvalid: 'deleteInvalidSan',
    list: 'listSavedSan',
    invalidTen: 'mgg_san_ten',
  },
  kdl: {
    label: 'mã giảm giá KDL',
    find: 'findActiveKdl',
    save: 'saveKdl',
    unsave: 'unsaveKdl',
    invalid: 'listInvalidKdl',
    removeInvalid: 'deleteInvalidKdl',
    list: 'listSavedKdl',
    invalidTen: 'mgg_kdl_ten',
  },
};

function normalizeKind(raw) {
  const kind = String(raw || '').trim();
  if (!KINDS[kind]) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Loại voucher không hợp lệ');
  return KINDS[kind];
}

function money(value) {
  return value === null || value === undefined ? null : String(value);
}

function decorate(row, loai, savedIds) {
  return {
    loai,
    voucher_token: encodeEntitySlug(row.ten, row.ma),
    ten: row.ten,
    mota: row.mota,
    hinhanh: row.hinhanh,
    video: row.video || null,
    phantram: Number(row.phantram),
    giatri_don_toi_thieu: money(row.giatri_don_toi_thieu),
    so_tien_giam_toi_da: money(row.so_tien_giam_toi_da),
    soluongconlai: Number(row.soluongconlai),
    batdau: row.batdau,
    ketthuc: row.ketthuc,
    kdl_ten: row.kdl_ten || null,
    kdl_slug: row.kdl_ma ? encodeEntitySlug(row.kdl_ten, row.kdl_ma) : null,
    da_luu: savedIds.has(row.ma),
  };
}

async function listPublic(khMa, kdlSlug = null) {
  const targetKdlMa = kdlSlug ? decodeEntitySlug(kdlSlug) : null;
  const [san, kdl, savedSan, savedKdl] = await Promise.all([
    targetKdlMa ? [] : model.listActiveSan(),
    model.listActiveKdl(),
    khMa && !targetKdlMa ? model.savedSanIds(khMa) : [],
    khMa ? model.savedKdlIds(khMa) : [],
  ]);
  const setSan = new Set(savedSan);
  const setKdl = new Set(savedKdl);
  const kdlRows = targetKdlMa ? kdl.filter((r) => r.kdl_ma === targetKdlMa) : kdl;
  return {
    san: san.map((row) => decorate(row, 'san', setSan)),
    kdl: kdlRows.map((row) => decorate(row, 'kdl', setKdl)),
  };
}

async function listPublicPage(khMa, query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const loai = query.loai === 'kdl' ? 'kdl' : 'san';
  const kdlSlug = query.kdl_slug ? String(query.kdl_slug).trim() : '';
  const targetKdlMa = kdlSlug ? decodeEntitySlug(kdlSlug) : null;
  const [rows, soLuongSan, soLuongKdl, savedIds] = await Promise.all([
    loai === 'kdl' ? model.listActiveKdl(targetKdlMa, limit, offset) : (targetKdlMa ? [] : model.listActiveSan(limit, offset)),
    targetKdlMa ? 0 : model.countActiveSan(),
    model.countActiveKdl(targetKdlMa),
    khMa ? (loai === 'kdl' ? model.savedKdlIds(khMa) : model.savedSanIds(khMa)) : [],
  ]);
  const so_luong = { san: soLuongSan, kdl: soLuongKdl };
  const setSaved = new Set(savedIds);
  return {
    loai,
    items: rows.map((row) => decorate(row, loai, setSaved)),
    meta: buildMeta(page, pageSize, so_luong[loai]),
    so_luong,
  };
}

async function purgeInvalid(khMa) {
  const [banSan, banKdl] = await Promise.all([model.listInvalidSan(khMa), model.listInvalidKdl(khMa)]);
  if (!banSan.length && !banKdl.length) return;
  await withTransaction(async (client) => {
    await model.deleteInvalidSan(khMa, client);
    await model.deleteInvalidKdl(khMa, client);
  });
  const removed = [
    ...banSan.map((row) => ({ ten: row.mgg_san_ten, label: 'mã giảm giá Sàn' })),
    ...banKdl.map((row) => ({ ten: row.mgg_kdl_ten, label: 'mã giảm giá KDL' })),
  ];
  for (const item of removed) {
    const ten = item.ten || 'không xác định';
    await notifyKh({
      kh_ma: khMa,
      ten: 'Đã gỡ mã giảm giá khỏi kho voucher',
      noidung: `Mã "${ten}" (${item.label}) đã hết hạn, hết lượt hoặc bị tắt nên được gỡ khỏi kho voucher của bạn.`,
    });
  }
}

/**
 * Kho voucher đã lưu: phân trang từ server theo `loai` (san|kdl) để FE cuộn tới đâu tải tới đó.
 * `so_luong` trả kèm số lượng của cả 2 loại để hiển thị tiêu đề mục mà không phải gọi thêm.
 */
async function listWallet(khMa, query = {}) {
  await purgeInvalid(khMa);
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const loai = query.loai === 'kdl' ? 'kdl' : 'san';
  const [rows, soLuongSan, soLuongKdl] = await Promise.all([
    model[loai === 'kdl' ? 'listSavedKdl' : 'listSavedSan'](khMa, limit, offset),
    model.countSavedSan(khMa),
    model.countSavedKdl(khMa),
  ]);
  const so_luong = { san: soLuongSan, kdl: soLuongKdl };
  return {
    loai,
    items: rows.map((row) => decorate(row, loai, new Set([row.ma]))),
    meta: buildMeta(page, pageSize, so_luong[loai]),
    so_luong,
  };
}

async function save(khMa, rawKind, voucherToken) {
  const conf = normalizeKind(rawKind);
  if (!voucherToken) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Thiếu mã voucher cần lưu');
  const ma = decodeEntitySlug(voucherToken);
  if (!(await model[conf.find](ma))) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, `Không tìm thấy ${conf.label} còn hiệu lực`);
  }
  await model[conf.save](ma, khMa);
  return { saved: true, message: `Đã lưu ${conf.label} vào kho voucher` };
}

async function unsave(khMa, rawKind, voucherToken) {
  const conf = normalizeKind(rawKind);
  if (!voucherToken) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Thiếu mã voucher cần bỏ lưu');
  const ma = decodeEntitySlug(voucherToken);
  await model[conf.unsave](ma, khMa);
  return { saved: false, message: `Đã bỏ lưu ${conf.label}` };
}

module.exports = { listPublic, listPublicPage, listWallet, save, unsave };
