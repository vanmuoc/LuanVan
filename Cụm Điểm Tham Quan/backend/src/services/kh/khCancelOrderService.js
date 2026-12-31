const model = require('../../models/kh/khCancelOrderModel');
const payeeModel = require('../../models/kh/thongTinNhanTienKhModel');
const { analyze } = require('./khCancelFeeHelper');
const { applyCancel, canRefundVoucherSan } = require('./khCancelApplyService');
const { withTransaction } = require('../../shared/utils/tx');
const { decodeEntitySlug } = require('../../shared/utils/slugToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const AUTO_REASON = 'Tự động hủy do quá 24 giờ chưa thanh toán';

function decodeToken(token) {
  try {
    return decodeEntitySlug(token);
  } catch (_) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy hóa đơn');
  }
}

async function loadState(hdMa, khMa, client, forUpdate) {
  const order = await model.findOrder(hdMa, khMa, client, forUpdate);
  if (!order) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy hóa đơn');
  // Chạy tuần tự trên cùng 1 client: pg không cho phép nhiều query đồng thời trên một connection.
  const subs = await model.listSubs(hdMa, client);
  const statuses = await model.listSubStatuses(hdMa, client);
  const parentStatus = await model.getParentStatus(hdMa, client);
  const checkedIn = await model.countCheckedIn(hdMa, client);
  const minAt = await model.minScheduleTime(hdMa, client);
  const minAtByKdl = await model.minScheduleTimeByKdl(hdMa, client);
  const policies = await model.listFeePolicies(subs.map((sub) => sub.kdl_ma), client);
  return { order, ctx: { subs, statuses, parentStatus, checkedIn, minAt, minAtByKdl, policies, now: Date.now() } };
}

async function preview(khMa, hdToken) {
  const state = await loadState(decodeToken(hdToken), khMa);
  return analyze(state.ctx).dto;
}

async function resolvePayee(khMa, analysis, payload, client) {
  if (!analysis.needRefund) return null;
  if (!payload.nhg_ma || !payload.ttnt_kh_sotaikhoan) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Vui lòng chọn tài khoản nhận tiền hoàn', [
      { field: 'ttnt_kh_sotaikhoan', message: 'Vui lòng chọn tài khoản nhận tiền hoàn' },
    ]);
  }
  const account = await payeeModel.findOne(khMa, payload.nhg_ma, payload.ttnt_kh_sotaikhoan, client);
  if (!account) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Tài khoản nhận tiền hoàn không thuộc tài khoản của bạn', [
      { field: 'ttnt_kh_sotaikhoan', message: 'Tài khoản nhận tiền hoàn không thuộc tài khoản của bạn' },
    ]);
  }
  return account;
}

async function cancelOrderByCustomer(khMa, hdToken, payload = {}) {
  const hdMa = decodeToken(hdToken);
  return withTransaction(async (client) => {
    const state = await loadState(hdMa, khMa, client, true);
    const analysis = analyze(state.ctx);
    if (!analysis.dto.co_the_huy) {
      const errors = analysis.dto.ly_do.map((message) => ({ field: 'hd_token', message }));
      throw new AppError(ERROR_CODES.CONFLICT, 409, analysis.dto.ly_do[0], errors);
    }
    const payee = await resolvePayee(khMa, analysis, payload, client);
    const lyDo = payload.ly_do || 'Khách không ghi lý do';
    return applyCancel(client, state, analysis, { lyDo, payee, byCustomer: true });
  });
}

// Tự động hủy đơn CHO_THANH_TOAN quá 24 giờ (không nhân bản lịch trình, không phát sinh hoàn tiền).
async function autoCancelExpiredUnpaidOrders() {
  const rows = await model.listOverdueUnpaidOrders();
  let daHuy = 0;
  for (const row of rows) {
    try {
      const done = await withTransaction(async (client) => {
        const state = await loadState(row.hd_kdl_ma, row.kh_ma, client, true);
        const analysis = analyze(state.ctx);
        if (!analysis.dto.co_the_huy || !canRefundVoucherSan(analysis)) return false;
        await applyCancel(client, state, analysis, { lyDo: AUTO_REASON, payee: null, byCustomer: false });
        return true;
      });
      if (done) daHuy += 1;
    } catch (err) {
      console.error('[BACKEND] Lỗi tự hủy đơn quá hạn:', err.message);
    }
  }
  return { da_huy: daHuy };
}

module.exports = {
  preview,
  cancelOrderByCustomer,
  autoCancelExpiredUnpaidOrders,
};
