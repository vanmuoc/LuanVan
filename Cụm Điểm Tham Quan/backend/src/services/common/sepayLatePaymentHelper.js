const model = require('../../models/common/sepayWebhookModel');
const notification = require('../../shared/services/notificationService');

/**
 * NC-04: tiền vào sau khi đơn đã bị hủy (quá hạn giữ chỗ) — không phát hành vé.
 * Ghi log chưa khớp để Sàn đối soát và báo KDL + Sàn phối hợp hoàn tiền thủ công cho khách.
 */
async function handleLatePayment({ gdspMa, madoisoat, amount, invoice, client }) {
  await model.updateResult(gdspMa, madoisoat, false,
    `Đơn ${madoisoat} đã bị hủy trước khi tiền vào — cần hoàn tiền cho khách`, client);
  await notification.notifyKdl({
    kdl_ma: invoice.kdl_ma,
    ten: 'Tiền vào đơn đã hủy',
    noidung: `Khách đã chuyển ${amount} đ cho đơn "${invoice.lt_ten}" (mã đối soát ${madoisoat}) nhưng đơn đã bị hủy trước đó. Vui lòng phối hợp hoàn tiền cho khách.`,
  }, client);
  await notification.notifySan({
    ten: 'Tiền vào đơn đã hủy',
    noidung: `Giao dịch ${madoisoat} (${amount} đ) tại Khu du lịch "${invoice.kdl_ten}" thuộc đơn đã hủy của khách "${invoice.lt_ten}". Đề nghị theo dõi hoàn tiền cho khách.`,
  }, client);
  return {
    duplicated: false, matched: false, madoisoat,
    message: 'Đơn đã hủy trước khi tiền vào — đã ghi log và báo KDL/Sàn hoàn tiền',
    can_hoan_tien: true,
  };
}

module.exports = { handleLatePayment };
