const lockModel = require('../../models/kh/checkoutLockModel');
const voucherModel = require('../../models/kh/checkoutVoucherModel');
const readModel = require('../../models/kh/khOrderReadModel');
const orderModel = require('../../models/kh/hoaDonKhModel');
const ticketIssue = require('./ticketIssueHelper');
const { computeOrder } = require('./orderPricingHelper');
const { lockStock, lockVouchers } = require('./checkoutGuardHelper');
const { fail, decodeOrFail, priceLine, decodeSelections } = require('./checkoutShared');
const { fromCents } = require('../../shared/utils/money');
const { withTransaction } = require('../../shared/utils/tx');
const { nextCode } = require('../../shared/utils/codeGenerator');
const { encodeEntitySlug } = require('../../shared/utils/slugToken');
const { notifyKh, notifyKdl } = require('../../shared/services/notificationService');
const { ERROR_CODES } = require('../../shared/errors/codes');
const paymentWindow = require('./paymentWindow');
const holdCancelService = require('./khHoldCancelService');

/** "3 phút" / "45 giây" theo cấu hình giữ chỗ, không hard-code vào nội dung thông báo. */
function holdText() {
  const seconds = paymentWindow.holdSeconds();
  return seconds >= 60 ? `${Math.round(seconds / 60)} phút` : `${seconds} giây`;
}

async function checkout(khMa, payload) {
  const ltMa = decodeOrFail(payload.lt_token, 'Lịch trình không hợp lệ');
  const { sanMa, kdl } = decodeSelections(payload);
  // Hủy lazy các đơn giữ chỗ đã quá hạn để khách đặt lại được ngay, không bị chặn oan.
  await holdCancelService.autoCancelExpiredHeldOrders(khMa);
  return withTransaction(async (client) => {
    const lt = await lockModel.findItinerary(ltMa, khMa, client, true);
    if (!lt) throw fail(404, ERROR_CODES.NOT_FOUND, 'Không tìm thấy lịch trình');
    if (lt.lt_dadat) throw fail(409, ERROR_CODES.CONFLICT, 'Lịch trình đã được đặt nên không thể đặt lại');
    // Mỗi lịch trình chỉ có 1 hóa đơn (UNIQUE lt_ma); chặn sớm để trả thông điệp rõ thay vì lỗi 23505.
    if (await orderModel.existsByItinerary(lt.lt_ma, client)) {
      throw fail(409, ERROR_CODES.CONFLICT, 'Lịch trình đã có hóa đơn nên không thể đặt lại. Hãy nhân bản lịch trình để đặt đơn mới.');
    }
    if (await lockModel.hasPendingOrder(khMa, client, paymentWindow.expireAfterSeconds())) {
      throw fail(409, ERROR_CODES.CONFLICT, 'Bạn đang có đơn hàng chưa hoàn tất, vui lòng hoàn thành hoặc hủy đơn cũ trước khi đặt đơn mới');
    }
    const priced = (await readModel.loadOrderLines(ltMa, client)).map(priceLine);
    if (!priced.length) throw fail(422, ERROR_CODES.VALIDATION_ERROR, 'Lịch trình đang trống');
    const kdlMas = [...new Set(priced.map((line) => line.kdl_ma))].sort();
    const missing = await lockModel.missingPayeeKdls(kdlMas, client);
    if (missing.length) {
      throw fail(422, ERROR_CODES.VALIDATION_ERROR, `Có ${missing.length} Khu du lịch chưa cấu hình tài khoản nhận tiền SePay`);
    }
    const stock = await lockStock(priced, client);
    const gTotal = priced.reduce((sum, line) => sum + line.thanhtienCents, 0n);
    const { sanRow, kdlRows } = await lockVouchers(kdl, kdlMas, sanMa, gTotal, client);
    for (const line of priced) {
      if (line.loai === 'dich-vu') await lockModel.updateDichVuSnapshot(line, client);
      else await lockModel.updateDtqSnapshot(line, client);
    }
    const kdlVouchers = {};
    for (const [kdlMa, row] of kdlRows) {
      kdlVouchers[kdlMa] = { phantram: row.mgg_kdl_phantram, max: row.mgg_kdl_sotiengiamtoidamoilan };
    }
    const computed = computeOrder(priced, { sanPercent: sanRow?.mgg_san_phantramgiam, kdlVouchers });
    const hdMa = await nextCode('HD', 'hoadonkhudulich', 'hd_kdl_ma', 6, client);
    await orderModel.insertParent({
      hd_kdl_ma: hdMa, hd_kdl_ghichu: payload.ghichu,
      hd_kdl_tongtiendichvu: fromCents(computed.totals.tongDv),
      hd_kdl_tongtiendiemthamquan: fromCents(computed.totals.tongDtq),
      hd_kdl_tongtienchieckhaudv: fromCents(computed.totals.chieckhauDv),
      hd_kdl_tongtienchieckhaudtq: fromCents(computed.totals.chieckhauDtq),
      hd_kdl_tongtienphuphi: '0.00',
      hd_kdl_tongtiengiamkdl: fromCents(computed.totals.giamKdl),
      hd_kdl_tongtiengiamsan: fromCents(computed.totals.giamSan),
      hd_kdl_tongtienthanhtoan: fromCents(computed.totals.thanhToan),
      lt_ma: lt.lt_ma, kh_ma: khMa, mgg_san_ma: sanRow?.mgg_san_ma || null, pttt_ma: 'THANH_TOAN_QR',
    }, client);
    for (const sub of computed.suborders) {
      const madoisoat = await nextCode('HDKDL', 'hoadonkdltheokdl', 'hdtkdl_madoisoat', 6, client);
      await orderModel.insertSub({
        hd_kdl_ma: hdMa, kdl_ma: sub.kdl_ma, hdtkdl_madoisoat: madoisoat,
        hdtkdl_tongtiendichvu: fromCents(sub.tongDv),
        hdtkdl_tongtiendiemthamquan: fromCents(sub.tongDtq),
        hdtkdl_tongtienchieckhaudv: fromCents(sub.chieckhauDv),
        hdtkdl_tongtienchieckhaudtq: fromCents(sub.chieckhauDtq),
        hdtkdl_tongtienphuphi: '0.00',
        hdtkdl_tongtiengiamkdl: fromCents(sub.giamKdl),
        hdtkdl_tongtiengiamsan: fromCents(sub.giamSan),
        hdtkdl_tongtienthanhtoan: fromCents(sub.thanhToan),
        hdtkdl_tienkdlthucnhan: fromCents(sub.kdlThucNhan),
        hdtkdl_ghichu: null,
        mgg_kdl_ma: kdlRows.get(sub.kdl_ma)?.mgg_kdl_ma || null,
      }, client);
    }
    for (const need of stock.dv.values()) await lockModel.decrementDvStock(need, need.need, client);
    for (const need of stock.dtq.values()) await lockModel.decrementDtqStock(need, need.need, client);
    for (const row of kdlRows.values()) await voucherModel.decrementVoucherKdl(row.mgg_kdl_ma, client);
    if (sanRow) await voucherModel.decrementVoucherSan(sanRow.mgg_san_ma, client);
    const dvQty = new Map();
    const dtqQty = new Map();
    for (const line of priced) {
      const bucket = line.loai === 'dich-vu' ? dvQty : dtqQty;
      bucket.set(line.ma, (bucket.get(line.ma) || 0) + Number(line.soluong));
    }
    for (const [ma, qty] of dvQty) await lockModel.incrementDvPurchase(ma, qty, client);
    for (const [ma, qty] of dtqQty) await lockModel.incrementDtqPurchase(ma, qty, client);
    await lockModel.markItineraryOrdered(lt.lt_ma, client);
    await orderModel.insertParentStatus(hdMa, 'CHO_THANH_TOAN', new Date(), null, client);
    const base = Date.now();
    let allPaid = true;
    for (const sub of computed.suborders) {
      await orderModel.insertSubStatus(hdMa, sub.kdl_ma, 'CHO_THANH_TOAN', new Date(), null, client);
      if (sub.thanhToan === 0n) {
        await orderModel.insertSubStatus(hdMa, sub.kdl_ma, 'DA_THANH_TOAN', new Date(base + 1), 'Phần đơn 0đ được thanh toán tự động', client);
        await ticketIssue.issueTicketsForSubOrder(hdMa, sub.kdl_ma, client);
      } else {
        allPaid = false;
      }
    }
    if (allPaid) {
      await orderModel.insertParentStatus(hdMa, 'DA_THANH_TOAN', new Date(base + 1), 'Toàn bộ đơn 0đ được thanh toán tự động', client);
    }
    await notifyKh({
      kh_ma: khMa,
      ten: allPaid ? 'Đặt đơn thành công' : 'Đơn hàng đã tạo – chờ thanh toán',
      noidung: allPaid
        ? `Bạn đã đặt đơn gồm ${computed.suborders.length} Khu du lịch với tổng thanh toán ${fromCents(computed.totals.thanhToan)} đ. Vé điện tử đã được phát hành.`
        : `Bạn đã tạo đơn gồm ${computed.suborders.length} Khu du lịch với tổng thanh toán ${fromCents(computed.totals.thanhToan)} đ. Vui lòng thanh toán trong ${holdText()}, sau đó đơn sẽ tự hủy và lịch trình vẫn được giữ trong giỏ để đặt lại.`,
    }, client);
    // KDL chỉ nhận thông báo "đơn hàng mới" khi thật sự có tiền vào (webhook SePay).
    // Riêng phần 0đ được thanh toán tự động ngay nên vẫn báo để KDL chuẩn bị phục vụ.
    for (const sub of computed.suborders) {
      if (sub.thanhToan !== 0n) continue;
      await notifyKdl({
        kdl_ma: sub.kdl_ma,
        ten: 'Đơn hàng mới',
        noidung: `Có đơn hàng mới (phần 0đ được thanh toán tự động) cho Khu du lịch của bạn.`,
      }, client);
    }
    const window = paymentWindow.windowOf(new Date());
    return {
      hd_token: encodeEntitySlug(lt.lt_ten, hdMa),
      tong_tien: fromCents(computed.totals.thanhToan),
      trang_thai: allPaid ? 'DA_THANH_TOAN' : 'CHO_THANH_TOAN',
      so_kdl: computed.suborders.length,
      can_thanh_toan: !allPaid,
      han_thanh_toan: window?.han_thanh_toan || null,
      so_giay_con_lai: window?.so_giay_con_lai ?? 0,
      don_con: computed.suborders.map((sub) => ({
        kdl_slug: encodeEntitySlug(sub.kdl_ten, sub.kdl_ma),
        kdl_ten: sub.kdl_ten,
        thanh_toan: fromCents(sub.thanhToan),
        trang_thai: sub.thanhToan === 0n ? 'DA_THANH_TOAN' : 'CHO_THANH_TOAN',
      })),
    };
  });
}

module.exports = { checkout };
