const model = require('../../models/kh/khCancelOrderModel');
const writeModel = require('../../models/kh/khCancelOrderWriteModel');
const orderModel = require('../../models/kh/hoaDonKhModel');
const payeeModel = require('../../models/kh/thongTinNhanTienKhModel');
const notification = require('../../shared/services/notificationService');
const { analyze, khMessage, kdlMessage, PENDING, PAID } = require('./khCancelFeeHelper');
const { cloneAfterCancel } = require('./khCancelOrderCloneService');
const { withTransaction } = require('../../shared/utils/tx');
const { nextCode } = require('../../shared/utils/codeGenerator');
const { fromCents } = require('../../shared/utils/money');
const { encodeEntitySlug, decodeEntitySlug } = require('../../shared/utils/slugToken');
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
  const policies = await model.listFeePolicies(subs.map((sub) => sub.kdl_ma), client);
  return { order, ctx: { subs, statuses, parentStatus, checkedIn, minAt, policies, now: Date.now() } };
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

const canRefundVoucherSan = (analysis) => analysis.items.every((item) => item.trang_thai === PENDING);

async function cancelOneItem(client, order, item, { ghichu, payee, base, index }) {
  const { sub, trang_thai: trangThai, fee } = item;
  for (const line of await model.listStockLines(order.hd_kdl_ma, sub.kdl_ma, client)) {
    if (line.loai === 'dich-vu') await writeModel.restoreDvStock(line, client);
    else await writeModel.restoreDtqStock(line, client);
  }
  await writeModel.deleteTickets(order.lt_ma, sub.kdl_ma, client);
  // Phần chưa thanh toán: hoàn lượt voucher; phần đã trả được hoàn bằng tiền.
  if (trangThai === PENDING && sub.mgg_kdl_ma) await writeModel.refundVoucherKdl(sub.mgg_kdl_ma, client);
  let refunded = null;
  if (trangThai === PAID && fee) {
    const feeMa = await nextCode('PPHDKDL', 'phuphi_hdkdl', 'pphdkdl_ma', 6, client);
    await writeModel.insertFee({
      ma: feeMa, ten: `Phí hủy đơn - ${sub.kdl_ten}`, mota: ghichu, sotien: fromCents(fee.fee),
      hd_kdl_ma: order.hd_kdl_ma, kdl_ma: sub.kdl_ma,
    }, client);
    await writeModel.updateSubCancelled({
      hd_kdl_ma: order.hd_kdl_ma, kdl_ma: sub.kdl_ma,
      phu_phi: fromCents(fee.fee), thuc_nhan: fromCents(fee.net),
    }, client);
    if (fee.refund > 0n && payee) {
      const htMa = await nextCode('HTKDL', 'hoantien_kdl', 'ht_kdl_ma', 6, client);
      await writeModel.insertRefund({
        ma: htMa, ten: `Hoàn tiền hủy đơn - ${sub.kdl_ten}`, mota: ghichu, sotien: fromCents(fee.refund),
        hd_kdl_ma: order.hd_kdl_ma, kdl_ma: sub.kdl_ma, kh_ma: order.kh_ma,
        nhg_ma: payee.nhg_ma, ttnt_kh_sotaikhoan: payee.ttnt_kh_sotaikhoan,
      }, client);
      refunded = { kdl_ten: sub.kdl_ten, so_tien: fromCents(fee.refund) };
    }
  }
  await orderModel.insertSubStatus(
    order.hd_kdl_ma, sub.kdl_ma, 'DA_HUY', new Date(base + index), ghichu, client
  );
  return refunded;
}

async function applyCancel(client, state, analysis, { lyDo, payee, byCustomer }) {
  const { order } = state;
  const lt = await model.getItinerary(order.lt_ma, client);
  const note = byCustomer ? `Khách hủy đơn: ${lyDo}` : lyDo;
  const base = Date.now();
  const hoanTien = [];
  let phiHuy = 0n;
  let index = 0;

  for (const item of analysis.items) {
    index += 1;
    const refunded = await cancelOneItem(client, order, item, { ghichu: note, payee, base, index });
    if (refunded) hoanTien.push(refunded);
    if (item.trang_thai === PAID && item.fee) phiHuy += item.fee.fee;
  }
  // Voucher Sàn chỉ hoàn khi cả đơn chưa thanh toán (đơn đã trả một phần không trả lại lượt).
  if (order.mgg_san_ma && canRefundVoucherSan(analysis)) {
    await writeModel.refundVoucherSan(order.mgg_san_ma, client);
  }
  await writeModel.recalcParent(order.hd_kdl_ma, client);
  await orderModel.insertParentStatus(order.hd_kdl_ma, 'DA_HUY', new Date(base + 1000), note, client);
  const lichTrinhMoi = byCustomer ? await cloneAfterCancel(order, lt, client) : null;

  const tienHoan = analysis.tienHoan;
  await notification.notifyKh({
    kh_ma: order.kh_ma, ten: 'Đơn hàng đã hủy', noidung: khMessage(lt, phiHuy, tienHoan),
  }, client);
  for (const item of analysis.items) {
    await notification.notifyKdl({
      kdl_ma: item.sub.kdl_ma, ten: 'Khách hủy đơn', noidung: kdlMessage(lt, item),
    }, client);
  }

  return {
    hd_token: encodeEntitySlug(lt?.lt_ten, order.hd_kdl_ma),
    trang_thai: 'DA_HUY',
    phi_huy: fromCents(phiHuy),
    tien_hoan: fromCents(tienHoan),
    so_kdl: analysis.items.length,
    hoan_tien: hoanTien,
    lich_trinh_moi: lichTrinhMoi,
  };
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

module.exports = { preview, cancelOrderByCustomer, autoCancelExpiredUnpaidOrders };
