const model = require('../../models/kh/khCancelOrderModel');
const writeModel = require('../../models/kh/khCancelOrderWriteModel');
const holdWriteModel = require('../../models/kh/khHoldOrderWriteModel');
const orderModel = require('../../models/kh/hoaDonKhModel');
const notification = require('../../shared/services/notificationService');
const { khMessage, kdlMessage, PENDING, PAID } = require('./khCancelFeeHelper');
const { cloneAfterCancel, cloneForExpiry } = require('./khCancelOrderCloneService');
const { nextCode } = require('../../shared/utils/codeGenerator');
const { fromCents } = require('../../shared/utils/money');
const { encodeEntitySlug } = require('../../shared/utils/slugToken');

const canRefundVoucherSan = (analysis) => analysis.items.every((item) => item.trang_thai === PENDING);

async function cancelOneItem(client, order, item, { ghichu, payee, base, index }) {
  const { sub, trang_thai: trangThai, fee } = item;
  // Hoàn tồn theo đúng thứ tự checkout đã khóa: toàn bộ DV trước (mã tăng dần), rồi DTQ.
  const lines = (await model.listStockLines(order.hd_kdl_ma, sub.kdl_ma, client))
    .sort((a, b) => {
      if (a.loai !== b.loai) return a.loai === 'dich-vu' ? -1 : 1;
      return String(a.ma).localeCompare(String(b.ma))
        || String(a.dtv_ma).localeCompare(String(b.dtv_ma))
        || String(a.kgpvkdl_ma).localeCompare(String(b.kgpvkdl_ma))
        || String(a.ngay).localeCompare(String(b.ngay));
    });
  for (const line of lines) {
    if (line.loai === 'dich-vu') {
      await writeModel.restoreDvStock(line, client);
      await holdWriteModel.decrementDvPurchase(line.ma, line.soluong, client);
    } else {
      await writeModel.restoreDtqStock(line, client);
      await holdWriteModel.decrementDtqPurchase(line.ma, line.soluong, client);
    }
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

function holdKhMessage(lt) {
  return `Đơn "${lt?.lt_ten || 'lịch trình'}" đã tự hủy vì quá hạn thanh toán. Lịch trình vẫn được giữ trong giỏ để bạn đặt lại.`;
}

async function applyCancel(client, state, analysis, { lyDo, payee, byCustomer, traGio = false }) {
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
  // Hết hạn giữ chỗ: trả lịch trình về giỏ bằng bản sao mới (lịch trình gốc đã gắn hóa đơn
  // nên không thể mở lại), không sinh bản sao "Đặt lại - …" và không báo KDL.
  const lichTrinhTraGio = traGio ? await cloneForExpiry(order, lt, client) : null;

  const tienHoan = analysis.tienHoan;
  await notification.notifyKh({
    kh_ma: order.kh_ma,
    ten: traGio ? 'Đơn đã tự hủy do quá hạn thanh toán' : 'Đơn hàng đã hủy',
    noidung: traGio ? holdKhMessage(lt) : khMessage(lt, phiHuy, tienHoan),
  }, client);
  // Đơn hết hạn chưa từng phát sinh giao dịch với KDL nên không báo KDL.
  if (!traGio) {
    for (const item of analysis.items) {
      await notification.notifyKdl({
        kdl_ma: item.sub.kdl_ma, ten: 'Khách hủy đơn', noidung: kdlMessage(lt, item),
      }, client);
    }
  }

  return {
    hd_token: encodeEntitySlug(lt?.lt_ten, order.hd_kdl_ma),
    trang_thai: 'DA_HUY',
    phi_huy: fromCents(phiHuy),
    tien_hoan: fromCents(tienHoan),
    so_kdl: analysis.items.length,
    hoan_tien: hoanTien,
    lich_trinh_moi: lichTrinhMoi || lichTrinhTraGio,
    da_mo_lai_lich_trinh: Boolean(lichTrinhTraGio),
  };
}

module.exports = { applyCancel, canRefundVoucherSan, holdKhMessage };
