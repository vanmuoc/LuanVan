const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { AppError } = require('../shared/errors/AppError');
const { ERROR_CODES } = require('../shared/errors/codes');

function extractBearer(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function verifyToken(req, _res, next) {
  const token = extractBearer(req);
  if (!token) {
    return next(new AppError(ERROR_CODES.UNAUTHORIZED, 401, 'Vui lòng đăng nhập để tiếp tục'));
  }
  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    req.auth = payload;
    return next();
  } catch (_) {
    return next(new AppError(ERROR_CODES.UNAUTHORIZED, 401, 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ'));
  }
}

function optionalVerifyToken(req, _res, next) {
  const token = extractBearer(req);
  if (!token) return next();
  try {
    req.auth = jwt.verify(token, env.JWT_SECRET);
  } catch (_) {
    req.auth = null;
  }
  return next();
}

function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.auth || !allowedRoles.includes(req.auth.role)) {
      return next(new AppError(ERROR_CODES.FORBIDDEN, 403, 'Bạn không có quyền thực hiện thao tác này'));
    }
    return next();
  };
}

module.exports = { verifyToken, optionalVerifyToken, requireRole };
