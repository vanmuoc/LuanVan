const { throwIfErrors, reqStr, optStr } = require('../common/rules');

/** Chấp nhận mảng [{ kdl_slug, mgg_token }] hoặc object { [kdl_slug]: mgg_token }. */
function normalizeKdlVouchers(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((item) => ({
        kdl_slug: String(item?.kdl_slug || '').trim(),
        mgg_token: String(item?.mgg_token || '').trim(),
      }))
      .filter((item) => item.kdl_slug && item.mgg_token);
  }
  if (typeof raw === 'object') {
    return Object.entries(raw)
      .map(([kdl_slug, mgg_token]) => ({ kdl_slug: String(kdl_slug), mgg_token: String(mgg_token) }))
      .filter((item) => item.kdl_slug && item.mgg_token);
  }
  return [];
}

function readCheckoutBody(body = {}) {
  const errors = [];
  const lt_token = reqStr(body.lt_token, 'lt_token', 'Lịch trình', 500, errors);
  const mgg_san_token = optStr(body.mgg_san_token, 'mgg_san_token', 'Mã giảm giá Sàn', 500, errors);
  const mgg_kdl_tokens = normalizeKdlVouchers(body.mgg_kdl_tokens);
  const ghichu = optStr(body.ghichu, 'ghichu', 'Ghi chú hóa đơn', 1000, errors);
  throwIfErrors(errors);
  return { lt_token, mgg_san_token, mgg_kdl_tokens, ghichu };
}

function validatePreview(body = {}) {
  const { ghichu: _ghichu, ...payload } = readCheckoutBody(body);
  return payload;
}

function validateCheckout(body = {}) {
  return readCheckoutBody(body);
}

module.exports = { validatePreview, validateCheckout, normalizeKdlVouchers };
