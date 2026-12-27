const model = require('../../models/common/settlementModel');
const ticketModel = require('../../models/common/settlementTicketModel');
const notification = require('../../shared/services/notificationService');
const env = require('../../config/env');
const { toCents } = require('../../shared/utils/money');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const CODE = /^(PTTPS|PTTG)\d{6,}$/;
const isSettlementCode = (code) => CODE.test(String(code || ''));

/**
 * Nhánh khớp mã PTTPS/PTTG trong SePay Webhook (Gói 5C).
 * Mọi lý do không khớp đều giữ cụm "Gói 5C" để tương thích test 4C.5 và dễ tra log.
 */
async function handleMatched({ owner, payload, amount, madoisoat, client, finish }) {
  const isFee = madoisoat.startsWith('PTTPS');
  const expectedRole = isFee ? 'san' : 'kdl';
  const label = isFee ? 'Mã tất toán phí sàn' : 'Mã trợ giá giảm giá Sàn';
  if (owner.loai !== expectedRole) {
    const ownerLabel = owner.loai === 'kdl' ? 'KDL' : 'Sàn';
    return finish(false, `${label} (Gói 5C) nhưng webhook thuộc tài khoản ${ownerLabel}`);
  }
  if (String(payload.accountNumber || '') !== String(owner.sotaikhoan)) {
    return finish(false, 'Sai số tài khoản nhận tiền so với tài khoản đăng ký webhook (Gói 5C)');
  }
  const ticket = isFee
    ? await ticketModel.lockFeeTicket(madoisoat, client)
    : await ticketModel.lockSubsidyTicket(madoisoat, client);
  if (!ticket) {
    const loai = isFee ? 'tất toán phí sàn' : 'trợ giá';
    return finish(false, `Không tìm thấy phiếu ${loai} ${madoisoat} (Gói 5C) khớp mã đối soát`);
  }
  const ticketOwner = isFee ? ticket.stmdtdl_ma : ticket.kdl_ma;
  if (owner.owner_ma && ticketOwner && owner.owner_ma !== ticketOwner) {
    return finish(false, `Phiếu ${madoisoat} không thuộc tài khoản nhận webhook này (Gói 5C)`);
  }
  const ticketAccount = isFee ? ticket.ttnt_stmdtdl_sotaikhoan : ticket.ttnt_kdl_sotaikhoan;
  const bankMismatch = owner.nhg_ma && ticket.nhg_ma && owner.nhg_ma !== ticket.nhg_ma;
  if (String(ticketAccount || '') !== String(owner.sotaikhoan || '') || bankMismatch) {
    return finish(false, `Phiếu ${madoisoat} không khớp tài khoản nhận tiền đã lưu trên phiếu (Gói 5C)`);
  }
  if (ticket.trangthai) {
    return finish(false, `Phiếu ${madoisoat} đã được thanh toán trước đó (Gói 5C)`);
  }
  if (toCents(amount) < toCents(ticket.tongtien)) {
    return finish(false, `Số tiền chuyển thiếu (cần ${ticket.tongtien} đ) cho phiếu ${madoisoat} (Gói 5C)`);
  }
  if (isFee) await model.markFeePaid(madoisoat, client);
  else await model.markSubsidyPaid(madoisoat, client);

  if (isFee) {
    const ten = 'KDL đã tất toán phí sàn';
    const noidung = `Phiếu ${madoisoat} trị giá ${ticket.tongtien} đ của "${ticket.kdl_ten}" đã được SePay xác nhận thanh toán.`;
    await notification.notifyKdl({ kdl_ma: ticket.kdl_ma, ten, noidung }, client);
    await notification.notifySan({ stmdtdl_ma: ticket.stmdtdl_ma, ten: 'Nhận thanh toán tất toán phí sàn', noidung }, client);
  } else {
    const ten = 'Sàn đã chuyển tiền trợ giá';
    const noidung = `Phiếu ${madoisoat} trị giá ${ticket.tongtien} đ đã được SePay xác nhận chuyển vào tài khoản KDL "${ticket.kdl_ten}".`;
    await notification.notifyKdl({ kdl_ma: ticket.kdl_ma, ten: 'Nhận trợ giá giảm giá Sàn', noidung }, client);
    await notification.notifySan({ stmdtdl_ma: ticket.stmdtdl_ma, ten, noidung }, client);
  }
  const result = await finish(true, `Khớp ${madoisoat} - xác nhận thanh toán 2 chiều (Gói 5C)`);
  return { ...result, loai_phieu: isFee ? 'PTTPS' : 'PTTG', trang_thai: 'DA_THANH_TOAN' };
}

function assertDev() {
  if (env.NODE_ENV === 'production') {
    throw new AppError(ERROR_CODES.FORBIDDEN, 403, 'Chức năng giả lập SePay chỉ mở ở môi trường phát triển');
  }
}

/** Giả lập webhook SePay (chỉ dev/test) cho phiếu PTTPS hoặc PTTG. */
async function simulateSettlement(kind, ma, processIncoming) {
  assertDev();
  const isFee = kind === 'PTTPS';
  if (!isFee && kind !== 'PTTG') {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Loại phiếu giả lập không hợp lệ');
  }
  const ticket = isFee
    ? await ticketModel.findFeeTicket(ma)
    : await ticketModel.findSubsidyTicket(ma);
  if (!ticket) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy phiếu cần giả lập thanh toán');
  }
  const owner = isFee
    ? await ticketModel.findFeeTicketPayee(ticket)
    : await ticketModel.findSubsidyTicketPayee(ticket);
  if (!owner?.secret) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, isFee
      ? 'Tài khoản Sàn đã lưu trên phiếu chưa cấu hình Webhook SePay'
      : 'Tài khoản KDL đã lưu trên phiếu chưa cấu hình Webhook SePay');
  }
  const code = isFee ? ticket.pttps_ma : ticket.pttg_ma;
  const amount = isFee ? ticket.pttps_tongtien : ticket.pttg_tongtien;
  const payload = {
    id: `DEV-${code}`,
    gateway: 'SePay Dev',
    accountNumber: owner.sotaikhoan,
    code,
    content: `Thanh toan ${code}`,
    transferType: 'IN',
    transferAmount: amount,
    referenceCode: `SIM-${code}`,
    transactionDate: new Date().toISOString(),
  };
  const webhookOwner = {
    loai: owner.loai,
    owner_ma: owner.owner_ma,
    sotaikhoan: owner.sotaikhoan,
    nhg_ma: owner.nhg_ma,
  };
  const result = await processIncoming(webhookOwner, payload, payload.id, 'IN');
  if (!result.matched) {
    const message = result.duplicated
      ? `Giao dịch giả lập ${code} đã được ghi nhận trước đó`
      : (result.message || `SePay chưa xác nhận được phiếu ${code}`);
    throw new AppError(ERROR_CODES.CONFLICT, 409, message);
  }
  return result;
}

module.exports = { isSettlementCode, handleMatched, simulateSettlement };
