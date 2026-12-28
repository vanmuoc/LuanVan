const env = require('../../config/env');

/** Số giây hợp lệ (không âm); giá trị rác trong .env rơi về mặc định. */
function asSeconds(value, fallback) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.floor(num) : fallback;
}

const holdSeconds = () => asSeconds(env.PAYMENT_HOLD_SECONDS, 180);
const graceSeconds = () => asSeconds(env.PAYMENT_GRACE_SECONDS, 60);
const holdMs = () => holdSeconds() * 1000;

/** Mốc hủy thật = tạo đơn + giữ chỗ + ân hạn (dùng cho job quét và truy vấn chặn đơn). */
const expireAfterSeconds = () => holdSeconds() + graceSeconds();

/** Hạn thanh toán & hạn ân hạn suy ra từ thời điểm lập đơn (không cần thêm cột DB). */
function deadlines(createdAt) {
  const created = createdAt instanceof Date ? createdAt : new Date(createdAt || Date.now());
  if (Number.isNaN(created.getTime())) return null;
  const hanThanhToan = new Date(created.getTime() + holdMs());
  const hetAnHan = new Date(hanThanhToan.getTime() + graceSeconds() * 1000);
  return { hanThanhToan, hetAnHan };
}

function remainingSeconds(deadline, now = Date.now()) {
  if (!deadline) return 0;
  const time = deadline instanceof Date ? deadline.getTime() : new Date(deadline).getTime();
  if (Number.isNaN(time)) return 0;
  return Math.max(0, Math.ceil((time - now) / 1000));
}

/** Gói dữ liệu thời gian trả ra API: FE luôn đếm theo server, không tin đồng hồ máy khách. */
function windowOf(createdAt, now = Date.now()) {
  const marks = deadlines(createdAt);
  if (!marks) return null;
  const conLai = remainingSeconds(marks.hanThanhToan, now);
  const anHanConLai = remainingSeconds(marks.hetAnHan, now);
  return {
    han_thanh_toan: marks.hanThanhToan.toISOString(),
    het_an_han: marks.hetAnHan.toISOString(),
    so_giay_con_lai: conLai,
    so_giay_an_han_con_lai: anHanConLai,
    qua_han: conLai === 0,
    da_het_an_han: anHanConLai === 0,
  };
}

module.exports = {
  holdSeconds,
  graceSeconds,
  holdMs,
  expireAfterSeconds,
  deadlines,
  remainingSeconds,
  windowOf,
};
