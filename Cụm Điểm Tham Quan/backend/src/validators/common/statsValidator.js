const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const NHOM = { ngay: 'day', thang: 'month', quy: 'quarter', nam: 'year' };

const fail = (message) => {
  throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, message);
};

function dateOrNull(value, label) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  if (!DATE_RE.test(raw)) fail(`${label} không đúng định dạng YYYY-MM-DD`);
  const d = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== raw) fail(`${label} không phải ngày hợp lệ`);
  return raw;
}

/** Chuẩn hóa bộ lọc thời gian dùng chung cho Dashboard KDL & Sàn (6B). */
function parseStatsQuery(query = {}) {
  const tuNgay = dateOrNull(query.tu_ngay, 'Từ ngày');
  const denNgay = dateOrNull(query.den_ngay, 'Đến ngày');
  if (tuNgay && denNgay && tuNgay > denNgay) fail('Từ ngày phải trước hoặc bằng đến ngày');
  const nhomTheo = String(query.nhom_theo || 'ngay').trim();
  if (!NHOM[nhomTheo]) fail('Nhóm theo chỉ nhận ngay, thang, quy hoặc nam');
  return {
    tu_ngay: tuNgay,
    den_ngay: denNgay,
    nhom_theo: nhomTheo,
    don_vi: NHOM[nhomTheo],
  };
}

module.exports = { parseStatsQuery, NHOM };
