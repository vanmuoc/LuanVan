const { toCents, fromCents, multiplyPercent } = require('../../shared/utils/money');
const { encodeEntitySlug } = require('../../shared/utils/slugToken');

const HOUR_MS = 3600000;
const PENDING = 'CHO_THANH_TOAN';
const PAID = 'DA_THANH_TOAN';
const DONE = 'HOAN_THANH';
const CANCELLED = 'DA_HUY';

/**
 * Phí hủy 1 KDL đã thanh toán (BigInt xu):
 * pphdkdl_sotien = MIN(hdtkdl_tongtienthanhtoan, G_i * pphd_kdl_phantram / 100).
 */
function feeOf(sub, policy) {
  const g = toCents(sub.hdtkdl_tongtiendichvu) + toCents(sub.hdtkdl_tongtiendiemthamquan);
  const paid = toCents(sub.hdtkdl_tongtienthanhtoan);
  const percent = policy.pphd_kdl_phantram == null ? '0' : String(policy.pphd_kdl_phantram);
  const raw = multiplyPercent(g, percent);
  const fee = raw > paid ? paid : (raw > 0n ? raw : 0n);
  // Chiết khấu Sàn bình quân của KDL trong đơn, áp lên phí hủy.
  const ck = toCents(sub.hdtkdl_tongtienchieckhaudv) + toCents(sub.hdtkdl_tongtienchieckhaudtq);
  const feeCk = g > 0n ? (fee * ck + g / 2n) / g : 0n;
  return { g, paid, fee, feeCk, refund: paid - fee, net: fee > feeCk ? fee - feeCk : 0n };
}

/** 3 điều kiện bắt buộc khi hủy phần đơn đã thanh toán. */
function paidReasons(policy, status, ctx) {
  if (!policy) return ['Khu du lịch chưa cấu hình chính sách phí hủy nên chưa thể hủy'];
  const reasons = [];
  if (ctx.checkedIn > 0) reasons.push('Đơn hàng đã có vé được check-in nên không thể hủy');
  const hours = policy.pphd_kdl_thoigiandoi;
  if (hours != null && ctx.now > new Date(status.thoidiem).getTime() + Number(hours) * HOUR_MS) {
    reasons.push(`Đã quá ${Number(hours)} giờ kể từ khi thanh toán nên không thể hủy`);
  }
  if (!ctx.minAt) reasons.push('Không xác định được thời điểm sử dụng để kiểm tra điều kiện hủy');
  else if (ctx.now >= new Date(ctx.minAt).getTime()) reasons.push('Đã tới thời điểm sử dụng dịch vụ nên không thể hủy');
  return reasons;
}

function itemDto(item) {
  return {
    kdl_ten: item.sub.kdl_ten,
    kdl_slug: encodeEntitySlug(item.sub.kdl_ten, item.sub.kdl_ma),
    trang_thai: item.trang_thai,
    thanh_toan: item.sub.hdtkdl_tongtienthanhtoan,
    phi_huy: item.fee ? fromCents(item.fee.fee) : '0.00',
    tien_hoan: item.fee ? fromCents(item.fee.refund) : '0.00',
    phan_tram: item.policy ? String(item.policy.pphd_kdl_phantram) : null,
    thoi_gian_doi: item.policy?.pphd_kdl_thoigiandoi == null ? null : Number(item.policy.pphd_kdl_thoigiandoi),
    ly_do: item.reasons,
  };
}

/**
 * Trả về { dto, items, phiHuy, tienHoan, needRefund }.
 * `dto` là dữ liệu hiển thị (không lộ khóa nội bộ), `items` dùng để ghi transaction hủy.
 */
function analyze(ctx) {
  const statusOf = new Map(ctx.statuses.map((row) => [row.kdl_ma, row]));
  const policyOf = new Map(ctx.policies.map((row) => [row.kdl_ma, row]));
  const trangThai = ctx.parentStatus?.trang_thai || PENDING;
  const reasons = [];
  if (trangThai === DONE) reasons.push('Đơn hàng đã hoàn thành nên không thể hủy');
  else if (trangThai === CANCELLED) reasons.push('Đơn hàng đã được hủy trước đó');
  else if (trangThai !== PENDING && trangThai !== PAID) reasons.push('Trạng thái đơn hàng hiện tại không thể hủy');

  let phiHuy = 0n;
  let tienHoan = 0n;
  let daTra = 0n;
  let chuaTra = 0n;
  const items = ctx.subs.map((sub) => {
    const status = statusOf.get(sub.kdl_ma);
    const trang_thai = status?.trang_thai || PENDING;
    const policy = policyOf.get(sub.kdl_ma) || null;
    const paid = toCents(sub.hdtkdl_tongtienthanhtoan);
    const item = { sub, trang_thai, policy, fee: null, reasons: [] };
    if (trang_thai === PAID) {
      daTra += paid;
      item.reasons = paidReasons(policy, status, ctx);
      if (policy) item.fee = feeOf(sub, policy);
      if (item.fee) {
        phiHuy += item.fee.fee;
        tienHoan += item.fee.refund;
      }
    } else if (trang_thai === DONE) {
      daTra += paid;
      item.reasons = ['Khu du lịch này đã hoàn thành nên không thể hủy'];
    } else if (trang_thai === CANCELLED) {
      item.reasons = ['Khu du lịch này đã được hủy trước đó'];
    } else {
      chuaTra += paid;
    }
    for (const text of item.reasons) reasons.push(`${sub.kdl_ten}: ${text}`);
    return item;
  });

  return {
    items,
    phiHuy,
    tienHoan,
    needRefund: tienHoan > 0n,
    dto: {
      trang_thai: trangThai,
      co_the_huy: reasons.length === 0,
      ly_do: reasons,
      tong: {
        phi_huy: fromCents(phiHuy),
        tien_hoan: fromCents(tienHoan),
        da_thanh_toan: fromCents(daTra),
        cho_thanh_toan: fromCents(chuaTra),
      },
      don_con: items.map(itemDto),
    },
  };
}

/** Nội dung thông báo cho Khách hàng sau khi hủy đơn. */
function khMessage(lt, phiHuy, tienHoan) {
  const refund = tienHoan > 0n
    ? ` và sẽ hoàn lại ${fromCents(tienHoan)} đ vào tài khoản nhận tiền bạn đã chọn`
    : '';
  return `Đơn "${lt?.lt_ten || 'lịch trình'}" đã được hủy. Phí hủy ${fromCents(phiHuy)} đ${refund}.`;
}

/** Nội dung thông báo cho KDL: phí hủy được giữ lại, phần thừa phải chuyển hoàn khách. */
function kdlMessage(lt, item) {
  const fee = item.fee
    ? ` Phí hủy ${fromCents(item.fee.fee)} đ (thực nhận sau chiết khấu Sàn ${fromCents(item.fee.net)} đ).`
    : ' Không phát sinh phí hủy.';
  const refund = item.fee && item.fee.refund > 0n
    ? ` Vui lòng chuyển hoàn ${fromCents(item.fee.refund)} đ cho khách và lưu ảnh minh chứng.`
    : '';
  return `Khách đã hủy đơn "${lt?.lt_ten || ''}".${fee}${refund}`;
}

module.exports = { analyze, khMessage, kdlMessage, HOUR_MS, PENDING, PAID, DONE, CANCELLED };
