const model = require('../../models/kdl/kdlVoucherModel');
const { nextCode } = require('../../shared/utils/codeGenerator');
const { withTransaction } = require('../../shared/utils/tx');
const { notifyKh } = require('../../shared/services/notificationService');
const { unlinkIfReplaced, unlinkLocalUpload } = require('../../shared/utils/uploadFiles');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const NOT_FOUND = 'Không tìm thấy mã giảm giá của khu du lịch';

function requireFound(row) {
  if (!row) throw new AppError(ERROR_CODES.NOT_FOUND, 404, NOT_FOUND);
  return row;
}

function tinhTongGio(batdau, ketthuc) {
  const ms = new Date(ketthuc).getTime() - new Date(batdau).getTime();
  return Math.max(1, Math.round(ms / 3600000));
}

function buildPayload(payload) {
  return {
    ...payload,
    mgg_kdl_tongthoigian: tinhTongGio(payload.mgg_kdl_thoigianbatdau, payload.mgg_kdl_thoigianketthuc),
  };
}

async function notifyFollowers(kdlMa, row, client) {
  const followers = await model.followerKh(kdlMa, client);
  const noidung = `Khu du lịch bạn theo dõi vừa phát hành mã "${row.mgg_kdl_ten}" giảm ${Number(row.mgg_kdl_phantram)}%. Lưu ngay vào kho voucher để dùng khi đặt đơn.`;
  for (const item of followers) {
    await notifyKh({ kh_ma: item.kh_ma, ten: 'Ưu đãi mới từ KDL bạn theo dõi', noidung }, client);
  }
}

async function notifySavers(ma, row, client) {
  const savers = await model.saverKh(ma, client);
  const noidung = `Mã "${row.mgg_kdl_ten}" bạn đã lưu vừa ngừng áp dụng. Hãy chọn ưu đãi khác trong kho voucher.`;
  for (const item of savers) {
    await notifyKh({ kh_ma: item.kh_ma, ten: 'Mã giảm giá đã ngừng áp dụng', noidung }, client);
  }
}

const listVouchers = (kdlMa) => model.listByKdl(kdlMa);

async function listVouchersPage(kdlMa, query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const [items, total] = await Promise.all([model.listByKdl(kdlMa, limit, offset), model.countByKdl(kdlMa)]);
  return { items, meta: buildMeta(page, pageSize, total) };
}

async function createVoucher(kdlMa, payload) {
  return withTransaction(async (client) => {
    const ma = await nextCode('MGGKDL', 'magiamgiakhudulich', 'mgg_kdl_ma', 6, client);
    const row = await model.insert({ ...buildPayload(payload), mgg_kdl_ma: ma, kdl_ma: kdlMa }, client);
    if (row.mgg_kdl_trangthai) await notifyFollowers(kdlMa, row, client);
    return { ...row, message: 'Đã tạo mã giảm giá' };
  });
}

async function updateVoucher(kdlMa, ma, payload) {
  const current = requireFound(await model.findOwned(ma, kdlMa));
  const nextPayload = {
    ...payload,
    mgg_kdl_hinhanh: payload.remove_hinhanh
      ? null
      : (payload.mgg_kdl_hinhanh || current.mgg_kdl_hinhanh || null),
  };
  const updated = await withTransaction(async (client) => {
    const row = await model.update(ma, kdlMa, buildPayload(nextPayload), client);
    if (current.mgg_kdl_trangthai && !row.mgg_kdl_trangthai) {
      await notifySavers(ma, row, client);
      await model.deleteSavers(ma, client);
    }
    if (!current.mgg_kdl_trangthai && row.mgg_kdl_trangthai) await notifyFollowers(kdlMa, row, client);
    return { ...row, message: 'Đã cập nhật mã giảm giá' };
  });
  unlinkIfReplaced(current.mgg_kdl_hinhanh, updated.mgg_kdl_hinhanh);
  return updated;
}

async function deleteVoucher(kdlMa, ma) {
  const current = requireFound(await model.findOwned(ma, kdlMa));
  await model.remove(ma, kdlMa);
  unlinkLocalUpload(current.mgg_kdl_hinhanh);
  return { deleted: true, message: 'Đã xóa mã giảm giá' };
}

module.exports = { listVouchers, listVouchersPage, createVoucher, updateVoucher, deleteVoucher };
