const { AppError } = require('../errors/AppError');
const { ERROR_CODES } = require('../errors/codes');
const { LOGIN_LOCK } = require('../constants');

const store = new Map();

function makeKey(scope, identifier) {
  return `${scope}:${String(identifier || '').trim().toLowerCase()}`;
}

function assertNotLocked(scope, identifier, now = Date.now()) {
  const key = makeKey(scope, identifier);
  const entry = store.get(key);
  if (!entry) return;
  if (entry.lockedUntil && entry.lockedUntil > now) {
    const remainMin = Math.ceil((entry.lockedUntil - now) / 60000);
    throw new AppError(
      ERROR_CODES.RATE_LIMITED,
      429,
      `Tài khoản tạm khóa đăng nhập do nhập sai 5 lần liên tiếp. Vui lòng thử lại sau ${remainMin} phút.`
    );
  }
  if (entry.lockedUntil && entry.lockedUntil <= now) {
    store.delete(key);
  }
}

function recordFailure(scope, identifier, now = Date.now()) {
  const key = makeKey(scope, identifier);
  const prev = store.get(key);
  const count = (prev?.count || 0) + 1;
  const lockedUntil = count >= LOGIN_LOCK.MAX_ATTEMPTS ? now + LOGIN_LOCK.WINDOW_MS : 0;
  store.set(key, { count, lockedUntil });
  return { count, lockedUntil };
}

function resetFailures(scope, identifier) {
  store.delete(makeKey(scope, identifier));
}

function clearAllLocks() {
  store.clear();
}

module.exports = {
  assertNotLocked,
  recordFailure,
  resetFailures,
  clearAllLocks,
};
