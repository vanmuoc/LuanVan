const model = require('../../models/kh/khCancelOrderModel');
const holdModel = require('../../models/kh/khHoldOrderModel');
const { applyCancel } = require('./khCancelApplyService');
const { withTransaction } = require('../../shared/utils/tx');
const { decodeEntitySlug } = require('../../shared/utils/slugToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');
const paymentWindow = require('./paymentWindow');

const HOLD_REASON = 'Tự động hủy do quá hạn thanh toán giữ chỗ';
const PENDING = 'CHO_THANH_TOAN';
const PAID = 'DA_THANH_TOAN';
const DONE = 'HOAN_THANH';
const CANCELLED = 'DA_HUY';

function decodeToken(token) {
  try {
    return decodeEntitySlug(token);
  } catch (_) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy hóa đơn');
  }
}

function notCancelled(trangThai, lyDo, thongDiep) {
  return { da_huy: false, trang_thai: trangThai, ly_do: lyDo, thong_diep: thongDiep };
}

/**
 * NC-04: hủy một đơn đang giữ chỗ trong transaction đã mở.
 * Chỉ hủy khi đơn cha còn CHO_THANH_TOAN và chưa KDL nào trả tiền.
 */
async function cancelHeldInTx(client, hdMa, khMa, lyDo = HOLD_REASON) {
  const order = await model.findOrder(hdMa, khMa, client, true);
  if (!order) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy hóa đơn');
  await holdModel.lockSubs(hdMa, client);
  const statuses = await model.listSubStatuses(hdMa, client);
  const parentStatus = await model.getParentStatus(hdMa, client);
  const trangThai = parentStatus?.trang_thai || PENDING;

  if (statuses.some((row) => row.trang_thai === PAID || row.trang_thai === DONE)) {
    return notCancelled(trangThai, 'DA_CO_THANH_TOAN',
      'Đơn đã có Khu du lịch thanh toán nên không thể hủy tự động');
  }
  if (trangThai === CANCELLED) {
    return notCancelled(CANCELLED, 'DA_HUY_TRUOC_DO', 'Đơn đã được hủy trước đó');
  }
  if (trangThai !== PENDING) {
    return notCancelled(trangThai, 'TRANG_THAI_KHONG_HOP_LE', 'Đơn không còn ở trạng thái chờ thanh toán');
  }

  const subs = await model.listSubs(hdMa, client);
  const statusOf = new Map(statuses.map((row) => [row.kdl_ma, row.trang_thai]));
  const items = subs.map((sub) => ({
    sub,
    trang_thai: statusOf.get(sub.kdl_ma) || PENDING,
    policy: null,
    fee: null,
    reasons: [],
  }));
  const analysis = {
    items,
    phiHuy: 0n,
    tienHoan: 0n,
    needRefund: false,
    dto: { trang_thai: trangThai, co_the_huy: true, ly_do: [], don_con: [] },
  };
  const result = await applyCancel(client, { order }, analysis, {
    lyDo, payee: null, byCustomer: false, traGio: true,
  });
  return { ...result, da_huy: true, ly_do: 'DA_HUY', thong_diep: 'Đã hủy đơn giữ chỗ' };
}

/** Khách bấm "Đóng và hủy đơn" ở màn thanh toán (idempotent, không phụ thuộc hạn). */
async function cancelHeldOrder(khMa, hdToken) {
  const hdMa = decodeToken(hdToken);
  return withTransaction((client) => cancelHeldInTx(client, hdMa, khMa));
}

/** Quét các đơn giữ chỗ đã quá hạn + ân hạn; truyền khMa để chỉ quét của một khách. */
async function autoCancelExpiredHeldOrders(khMa = null) {
  const rows = await holdModel.listExpiredHeldOrders(paymentWindow.expireAfterSeconds(), khMa);
  let daHuy = 0;
  for (const row of rows) {
    try {
      const result = await withTransaction((client) => cancelHeldInTx(client, row.hd_kdl_ma, row.kh_ma));
      if (result.da_huy) daHuy += 1;
    } catch (err) {
      console.error('[BACKEND] Lỗi tự hủy đơn hết hạn giữ chỗ:', err.message);
    }
  }
  return { da_huy: daHuy };
}

module.exports = { cancelHeldOrder, cancelHeldInTx, autoCancelExpiredHeldOrders };
