const model = require('../../models/san/sanVoucherModel');
const { nextCode } = require('../../shared/utils/codeGenerator');
const { withTransaction } = require('../../shared/utils/tx');
const { notifyKh } = require('../../shared/services/notificationService');
const { unlinkIfReplaced, unlinkLocalUploads } = require('../../shared/utils/uploadFiles');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const NOT_FOUND = 'Không tìm thấy mã giảm giá của Sàn';

function requireFound(row) {
  if (!row) throw new AppError(ERROR_CODES.NOT_FOUND, 404, NOT_FOUND);
  return row;
}

async function notifyAllKh(row, client) {
  const customers = await model.allKh(client);
  const noidung = `Sàn vừa phát hành voucher "${row.mgg_san_ten}" giảm ${Number(row.mgg_san_phantramgiam)}%. Lưu ngay vào kho voucher để dùng khi đặt đơn.`;
  for (const item of customers) {
    await notifyKh({ kh_ma: item.kh_ma, ten: 'Voucher mới toàn sàn', noidung }, client);
  }
}

async function notifySavers(ma, row, client) {
  const savers = await model.saverKh(ma, client);
  const noidung = `Mã "${row.mgg_san_ten}" bạn đã lưu vừa ngừng áp dụng. Hãy chọn ưu đãi khác trong kho voucher.`;
  for (const item of savers) {
    await notifyKh({ kh_ma: item.kh_ma, ten: 'Mã giảm giá Sàn đã ngừng áp dụng', noidung }, client);
  }
}

const listVouchers = (stmdtdlMa) => model.listBySan(stmdtdlMa);

async function listVouchersPage(stmdtdlMa, query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const [items, total] = await Promise.all([model.listBySan(stmdtdlMa, limit, offset), model.countBySan(stmdtdlMa)]);
  return { items, meta: buildMeta(page, pageSize, total) };
}

async function createVoucher(stmdtdlMa, payload) {
  return withTransaction(async (client) => {
    const ma = await nextCode('MGGSAN', 'magiamgiasan', 'mgg_san_ma', 6, client);
    const row = await model.insert({ ...payload, mgg_san_ma: ma, stmdtdl_ma: stmdtdlMa }, client);
    if (payload.thong_bao_toan_san) await notifyAllKh(row, client);
    return { ...row, message: 'Đã tạo mã giảm giá' };
  });
}

async function updateVoucher(stmdtdlMa, ma, payload) {
  const current = requireFound(await model.findOwned(ma, stmdtdlMa));
  const nextPayload = {
    ...payload,
    mgg_san_hinhanh: payload.remove_hinhanh
      ? null
      : (payload.mgg_san_hinhanh || current.mgg_san_hinhanh || null),
    mgg_san_video: payload.remove_video
      ? null
      : (payload.mgg_san_video || current.mgg_san_video || null),
  };
  const updated = await withTransaction(async (client) => {
    const row = await model.update(ma, stmdtdlMa, nextPayload, client);
    if (current.mgg_san_trangthai && !row.mgg_san_trangthai) {
      await notifySavers(ma, row, client);
      await model.deleteSavers(ma, client);
    }
    return { ...row, message: 'Đã cập nhật mã giảm giá' };
  });
  unlinkIfReplaced(current.mgg_san_hinhanh, updated.mgg_san_hinhanh);
  unlinkIfReplaced(current.mgg_san_video, updated.mgg_san_video);
  return updated;
}

async function deleteVoucher(stmdtdlMa, ma) {
  const current = requireFound(await model.findOwned(ma, stmdtdlMa));
  await model.remove(ma, stmdtdlMa);
  unlinkLocalUploads([current.mgg_san_hinhanh, current.mgg_san_video]);
  return { deleted: true, message: 'Đã xóa mã giảm giá' };
}

module.exports = { listVouchers, listVouchersPage, createVoucher, updateVoucher, deleteVoucher };
