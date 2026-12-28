const crypto = require('crypto');

const MAX_SKEW_SECONDS = 300;

/**
 * Xác thực chữ ký HMAC-SHA256 của SePay.
 * SePay ký chuỗi `{timestamp}.{raw_body}` bằng Secret Key và gửi:
 *   X-SePay-Signature: sha256={hex}
 *   X-SePay-Timestamp: {unix_seconds}
 */
function verifyHmac(signature, timestamp, rawBody, secret) {
  const ts = String(timestamp ?? '').trim();
  const sig = String(signature ?? '').trim();
  if (!secret || !sig || !rawBody || !/^\d+$/.test(ts)) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > MAX_SKEW_SECONDS) return false;
  const expected = `sha256=${crypto
    .createHmac('sha256', String(secret))
    .update(`${ts}.`)
    .update(rawBody)
    .digest('hex')}`;
  const given = Buffer.from(sig, 'utf8');
  const exp = Buffer.from(expected, 'utf8');
  return given.length === exp.length && crypto.timingSafeEqual(given, exp);
}

module.exports = { verifyHmac };
