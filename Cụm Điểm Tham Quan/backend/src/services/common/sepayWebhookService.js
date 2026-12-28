const crypto = require('crypto');
const model = require('../../models/common/sepayWebhookModel');
const settlementWebhook = require('./settlementWebhookService');
const latePayment = require('./sepayLatePaymentHelper');
const ticketIssue = require('../kh/ticketIssueHelper');
const notification = require('../../shared/services/notificationService');
const { withTransaction } = require('../../shared/utils/tx');
const { nextCode } = require('../../shared/utils/codeGenerator');
const { toCents, fromCents } = require('../../shared/utils/money');
const { decodeEntitySlug } = require('../../shared/utils/slugToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');
const { verifyHmac } = require('../../shared/utils/sepaySignature');

const MARKET_CODE = /\b(HDKDL\d{6,}|PTTPS\d{6,}|PTTG\d{6,})\b/i;

function verifySecret(header, secret) {
  const matched = String(header || '').match(/^(?:apikey|bearer)\s+(.+)$/i);
  if (!matched || !secret) return false;
  const given = Buffer.from(matched[1].trim(), 'utf8');
  const expected = Buffer.from(String(secret), 'utf8');
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

/** Hỗ trợ cả 2 kiểu xác thực của SePay: HMAC-SHA256 (ưu tiên) và API Key/Bearer. */
function isAuthorized(auth, secret) {
  if (!secret) return false;
  if (typeof auth === 'string') return verifySecret(auth, secret);
  if (auth?.signature) {
    return verifyHmac(auth.signature, auth.timestamp, auth.rawBody, secret);
  }
  return verifySecret(auth?.authorization, secret);
}

function parseAmount(value) {
  try {
    const cents = toCents(String(value ?? '').trim());
    if (cents <= 0n) throw new Error('non-positive');
    return fromCents(cents);
  } catch (_) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Số tiền giao dịch SePay không hợp lệ');
  }
}

function parseTransactionDate(value) {
  const raw = String(value || '').trim();
  if (!raw) return new Date();
  const iso = /[zZ]|[+-]\d{2}:?\d{2}$/.test(raw) ? raw : `${raw.replace(' ', 'T')}+07:00`;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

async function processIncoming(owner, payload, sepayId, type) {
  const text = `${payload.code || ''} ${payload.content || ''}`.trim();
  const codeMatch = text.match(MARKET_CODE);
  const madoisoat = codeMatch ? codeMatch[1].toUpperCase() : null;
  const amount = parseAmount(payload.transferAmount);
  return withTransaction(async (client) => {
    const gdspMa = await nextCode('GDSP', 'giaodich_sepay', 'gdsp_ma', 6, client);
    const log = await model.insertTransaction({
      gdsp_ma: gdspMa,
      gdsp_sepay_id: sepayId,
      gdsp_nganhang: String(payload.gateway || 'SePay'),
      gdsp_sotaikhoan: String(payload.accountNumber || owner.sotaikhoan),
      gdsp_loaigiaodich: type,
      gdsp_sotien: amount,
      gdsp_noidung: payload.content || null,
      gdsp_madoisoat: madoisoat,
      gdsp_mathamchieu: payload.referenceCode || null,
      gdsp_thoidiemgiaodich: parseTransactionDate(payload.transactionDate),
    }, client);
    if (!log) return { duplicated: true, matched: false, madoisoat };

    const finish = async (matched, message) => {
      await model.updateResult(gdspMa, madoisoat, matched, message, client);
      return { duplicated: false, matched, madoisoat, message };
    };

    if (type !== 'IN') return finish(false, 'Bỏ qua giao dịch tiền ra (OUT)');
    if (!madoisoat) return finish(false, 'Không bóc tách được mã đối soát trong nội dung');
    if (settlementWebhook.isSettlementCode(madoisoat)) {
      return settlementWebhook.handleMatched({ owner, payload, amount, madoisoat, client, finish });
    }
    if (owner.loai !== 'kdl') return finish(false, 'Mã đơn hàng nhưng webhook thuộc tài khoản Sàn');
    if (String(payload.accountNumber || '') !== String(owner.sotaikhoan)) {
      return finish(false, 'Sai số tài khoản nhận tiền so với tài khoản đăng ký webhook');
    }
    const invoice = await model.findInvoiceByMadoisoat(madoisoat, owner.owner_ma, client);
    if (!invoice) return finish(false, 'Không tìm thấy phần đơn khớp mã đối soát');
    const parentNow = await model.findLatestParentStatus(invoice.hd_kdl_ma, client);
    if (parentNow?.ttd_ma === 'DA_HUY') {
      return latePayment.handleLatePayment({ gdspMa, madoisoat, amount, invoice, client });
    }
    const latest = await model.findLatestSubStatus(invoice.hd_kdl_ma, invoice.kdl_ma, client);
    if (latest?.ttd_ma !== 'CHO_THANH_TOAN') {
      return finish(false, 'Phần đơn không ở trạng thái chờ thanh toán');
    }
    if (toCents(amount) < toCents(invoice.hdtkdl_tongtienthanhtoan)) {
      return finish(false, `Số tiền chuyển thiếu (cần ${invoice.hdtkdl_tongtienthanhtoan} đ)`);
    }

    const now = new Date();
    await model.insertSubStatus(invoice.hd_kdl_ma, invoice.kdl_ma, 'DA_THANH_TOAN', now,
      `SePay xác nhận tiền vào ${amount} đ`, client);
    await ticketIssue.issueTicketsForSubOrder(invoice.hd_kdl_ma, invoice.kdl_ma, client);
    const subs = await model.listLatestSubStatuses(invoice.hd_kdl_ma, client);
    const parent = await model.findLatestParentStatus(invoice.hd_kdl_ma, client);
    const allPaid = subs.length > 0
      && subs.every((row) => row.ttd_ma === 'DA_THANH_TOAN' || row.ttd_ma === 'HOAN_THANH');
    const parentSettled = parent?.ttd_ma === 'DA_THANH_TOAN' || parent?.ttd_ma === 'HOAN_THANH';
    if (allPaid && !parentSettled) {
      await model.insertParentStatus(invoice.hd_kdl_ma, 'DA_THANH_TOAN',
        new Date(now.getTime() + 1), 'Toàn bộ Khu du lịch trong đơn đã thanh toán', client);
    }
    await model.updateResult(gdspMa, madoisoat, true,
      `Khớp ${madoisoat} của "${invoice.kdl_ten}" — đã thanh toán & phát hành vé`, client);
    await notification.notifyKh({
      kh_ma: invoice.kh_ma,
      ten: 'Thanh toán thành công',
      noidung: `Đã nhận ${amount} đ cho Khu du lịch "${invoice.kdl_ten}" (đơn ${invoice.lt_ten}). Vé điện tử đã được phát hành.`,
    }, client);
    await notification.notifyKdl({
      kdl_ma: invoice.kdl_ma,
      ten: 'Khách đã thanh toán đơn',
      noidung: `Khách đã chuyển ${amount} đ cho phần đơn "${invoice.lt_ten}" (mã đối soát ${madoisoat}).`,
    }, client);
    return {
      duplicated: false, matched: true, madoisoat,
      trang_thai: 'DA_THANH_TOAN', da_thanh_toan_toan_don: allPaid,
    };
  });
}

async function handle(webhookToken, auth, payload) {
  const owner = await model.findPayeeByToken(String(webhookToken || '').trim());
  if (!owner) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy tài khoản nhận Webhook SePay');
  if (!isAuthorized(auth, owner.secret)) {
    throw new AppError(ERROR_CODES.UNAUTHORIZED, 401, 'Webhook Secret không hợp lệ');
  }
  const sepayId = String(payload?.id ?? '').trim();
  if (!sepayId) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Thiếu mã giao dịch SePay');
  const type = String(payload?.transferType || '').toUpperCase();
  if (type !== 'IN' && type !== 'OUT') {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Loại giao dịch SePay chỉ nhận IN hoặc OUT');
  }
  return processIncoming(owner, payload || {}, sepayId, type);
}

/** Chỉ mở ở môi trường dev: giả lập SePay bắn webhook cho đúng đơn con của khách. */
async function simulateForOrder(khMa, body = {}) {
  const hdMa = decodeEntitySlug(body.hd_token);
  const kdlMa = decodeEntitySlug(body.kdl_slug);
  const sub = await model.findOwnedSubOrder(hdMa, khMa, kdlMa);
  if (!sub) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy phần đơn cần thanh toán');
  const owner = await model.findDefaultPayeeByKdl(kdlMa);
  if (!owner?.secret) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Khu du lịch chưa cấu hình Webhook SePay');
  }
  const payload = {
    id: `DEV-${sub.hdtkdl_madoisoat}`,
    gateway: 'SePay Dev',
    accountNumber: owner.sotaikhoan,
    code: sub.hdtkdl_madoisoat,
    content: `Thanh toan don ${sub.hdtkdl_madoisoat}`,
    transferType: 'IN',
    transferAmount: sub.hdtkdl_tongtienthanhtoan,
    referenceCode: `SIM-${sub.hdtkdl_madoisoat}`,
    transactionDate: new Date().toISOString(),
  };
  return processIncoming(owner, payload, payload.id, 'IN');
}

const simulateFeeTicket = (ma) => settlementWebhook.simulateSettlement('PTTPS', ma, processIncoming);
const simulateSubsidyTicket = (ma) => settlementWebhook.simulateSettlement('PTTG', ma, processIncoming);

module.exports = {
  handle, simulateForOrder, simulateFeeTicket, simulateSubsidyTicket, processIncoming,
  verifySecret, parseAmount, parseTransactionDate,
};
