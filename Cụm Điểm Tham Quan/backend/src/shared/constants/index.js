const ROLES = Object.freeze({
  SAN: 'SAN',
  KDL: 'KDL',
  KH: 'KH',
});

const PTTT_DEFAULT = 'THANH_TOAN_QR';

const LOGIN_LOCK = Object.freeze({
  MAX_ATTEMPTS: 5,
  WINDOW_MS: 15 * 60 * 1000, // 15 phút
});

const UPLOAD_LIMITS = Object.freeze({
  IMAGE_MAX_BYTES: 5 * 1024 * 1024, // 5 MB
  VIDEO_MAX_BYTES: 50 * 1024 * 1024, // 50 MB
  FILE_MAX_BYTES: 10 * 1024 * 1024, // 10 MB
});

module.exports = {
  ROLES,
  PTTT_DEFAULT,
  LOGIN_LOCK,
  UPLOAD_LIMITS,
};
