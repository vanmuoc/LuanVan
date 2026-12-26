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

function validateGps(val, field, label, required, errors) {
  const s = String(val ?? '').trim();
  if (!s) {
    if (required) errors.push({ field, message: `${label} không được để trống` });
    return null;
  }
  const parts = s.split(',').map((p) => p.trim());
  if (parts.length !== 2) {
    errors.push({ field, message: `${label} phải có định dạng "lat,lng" (ví dụ: 10.0452,105.7469)` });
    return s;
  }
  const lat = Number(parts[0]);
  const lng = Number(parts[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    errors.push({ field, message: `${label} có tọa độ vĩ độ/kinh độ nằm ngoài phạm vi hợp lệ` });
    return s;
  }
  return `${lat},${lng}`;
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
