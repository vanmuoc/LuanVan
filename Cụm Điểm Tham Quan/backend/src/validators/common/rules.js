const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const PHONE_VN_RE = /^0\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ACCOUNT_NO_RE = /^[A-Za-z0-9]{4,50}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function throwIfErrors(errors) {
  if (errors.length > 0) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, errors[0].message, errors);
  }
}

function reqStr(val, field, label, maxLen = 255, errors = []) {
  const s = String(val ?? '').trim();
  if (!s) {
    errors.push({ field, message: `${label} không được để trống` });
    return '';
  }
  if (s.length > maxLen) {
    errors.push({ field, message: `${label} không được vượt quá ${maxLen} ký tự` });
  }
  return s;
}

function optStr(val, field, label, maxLen = 2000, errors = []) {
  if (val === undefined || val === null || String(val).trim() === '') return null;
  const s = String(val).trim();
  if (s.length > maxLen) {
    errors.push({ field, message: `${label} không được vượt quá ${maxLen} ký tự` });
  }
  return s;
}

function validatePhoneVN(val, field, label, errors) {
  const s = String(val ?? '').trim();
  if (!PHONE_VN_RE.test(s)) {
    errors.push({ field, message: `${label} phải gồm đúng 10 chữ số và bắt đầu bằng số 0` });
  }
  return s;
}

function validateEmail(val, field, label, required, errors) {
  const s = String(val ?? '').trim().toLowerCase();
  if (!s) {
    if (required) errors.push({ field, message: `${label} không được để trống` });
    return null;
  }
  if (s.length > 254 || !EMAIL_RE.test(s)) {
    errors.push({ field, message: `${label} không đúng định dạng email` });
  }
  return s;
}

function validatePassword(val, field, label, errors) {
  const s = String(val ?? '');
  if (s.length < 8 || !/[A-Za-z]/.test(s) || !/\d/.test(s)) {
    errors.push({
      field,
      message: `${label} phải có ít nhất 8 ký tự, bao gồm cả chữ cái và chữ số`,
    });
  }
  return s;
}

function validateConfirmPassword(password, confirmVal, field, label, errors) {
  if (confirmVal === undefined) return;
  if (String(confirmVal ?? '') !== password) {
    errors.push({
      field,
      message: `${label} không khớp với mật khẩu đã nhập`,
    });
  }
}

const GOOGLE_MAPS_HOSTS = new Set([
  'google.com',
  'www.google.com',
  'google.com.vn',
  'www.google.com.vn',
]);

function extractIframeSrc(raw) {
  if (!/<iframe\b/i.test(raw)) return null;
  const m = raw.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
  return m ? m[1].replace(/&amp;/gi, '&').trim() : '';
}

function checkGoogleMapsUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, reason: 'invalid' };
  }
  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname || '/';

  if (/^\/maps\/embed\b/i.test(pathname)) {
    return { ok: false, reason: 'embed' };
  }
  if (host === 'maps.app.goo.gl') {
    return pathname.length > 1 ? { ok: true } : { ok: false, reason: 'invalid' };
  }
  if (host === 'goo.gl') {
    return /^\/maps\/[^/]+/i.test(pathname) ? { ok: true } : { ok: false, reason: 'invalid' };
  }
  if (host === 'maps.google.com' || host === 'maps.google.com.vn') {
    return { ok: true };
  }
  if (GOOGLE_MAPS_HOSTS.has(host)) {
    return pathname === '/maps' || pathname.startsWith('/maps/')
      ? { ok: true }
      : { ok: false, reason: 'invalid' };
  }
  return { ok: false, reason: 'invalid' };
}

function validateGps(val, field, label, required, errors) {
  const raw = String(val ?? '').trim();
  if (!raw) {
    if (required) errors.push({ field, message: `${label} không được để trống` });
    return null;
  }
  const iframeSrc = extractIframeSrc(raw);
  if (iframeSrc === '') {
    errors.push({
      field,
      message: `${label} phải là đường dẫn chia sẻ Google Maps, không phải mã nhúng HTML`,
    });
    return raw;
  }
  const candidate = iframeSrc ?? raw;
  if (candidate.length > 2000) {
    errors.push({ field, message: `${label} không được vượt quá 2000 ký tự` });
    return candidate;
  }
  const verdict = checkGoogleMapsUrl(candidate);
  if (!verdict.ok) {
    errors.push({
      field,
      message:
        verdict.reason === 'embed'
          ? `${label} không dùng đường dẫn nhúng (/maps/embed); vui lòng dùng liên kết ở mục "Chia sẻ → Sao chép liên kết" trên Google Maps`
          : `${label} phải là đường dẫn liên kết Google Maps hợp lệ (ví dụ: https://maps.app.goo.gl/... hoặc https://www.google.com/maps/...)`,
    });
    return candidate;
  }
  return candidate;
}

function validateDateISO(val, field, label, required, errors) {
  if (val === undefined || val === null || String(val).trim() === '') {
    if (required) errors.push({ field, message: `${label} không được để trống` });
    return null;
  }
  const s = String(val).trim();
  if (!DATE_RE.test(s)) {
    errors.push({ field, message: `${label} phải có định dạng YYYY-MM-DD` });
  }
  return s;
}

function normalizeAccountHolder(val, field, label, errors) {
  const raw = reqStr(val, field, label, 100, errors);
  if (!raw) return '';
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'D')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function validateAccountNumber(val, field, label, errors) {
  const s = String(val ?? '').trim().replace(/\s+/g, '');
  if (!ACCOUNT_NO_RE.test(s)) {
    errors.push({ field, message: `${label} chỉ gồm chữ hoặc số (từ 4 đến 50 ký tự)` });
  }
  return s;
}

function parseOptionalBoolean(val) {
  if (val === true || val === 'true' || val === 1 || val === '1') return true;
  if (val === false || val === 'false' || val === 0 || val === '0') return false;
  return null;
}

module.exports = {
  throwIfErrors,
  reqStr,
  optStr,
  validatePhoneVN,
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  validateGps,
  validateDateISO,
  normalizeAccountHolder,
  validateAccountNumber,
  parseOptionalBoolean,
};
