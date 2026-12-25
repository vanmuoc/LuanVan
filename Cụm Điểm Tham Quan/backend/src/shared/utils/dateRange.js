const { AppError } = require('../errors/AppError');
const { ERROR_CODES } = require('../errors/codes');

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 24 * 60 * 60 * 1000;

function parseDateUtc(value) {
  const m = DATE_RE.exec(String(value ?? '').trim());
  if (!m) return null;
  const time = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(time) ? null : time;
}

function todayVn() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
}

function shiftDate(dateStr, days) {
  const base = parseDateUtc(dateStr);
  if (base === null) return null;
  return new Date(base + days * DAY_MS).toISOString().slice(0, 10);
}

/** Sinh danh sách ngày YYYY-MM-DD trong khoảng [tuNgay, denNgay], tối đa maxDays. */
function buildDateRange(tuNgay, denNgay, maxDays = 90) {
  const start = parseDateUtc(tuNgay);
  const end = parseDateUtc(denNgay);
  if (start === null || end === null) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Ngày bắt đầu và ngày kết thúc phải có định dạng YYYY-MM-DD');
  }
  if (end < start) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu');
  }
  const count = Math.floor((end - start) / DAY_MS) + 1;
  if (count > maxDays) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, `Mỗi lần chỉ được mở bán tối đa ${maxDays} ngày`);
  }
  const dates = [];
  for (let i = 0; i < count; i += 1) {
    dates.push(new Date(start + i * DAY_MS).toISOString().slice(0, 10));
  }
  return dates;
}

module.exports = { todayVn, shiftDate, buildDateRange };
