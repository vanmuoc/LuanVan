const crypto = require('crypto');
const env = require('../../config/env');
const { AppError } = require('../errors/AppError');
const { ERROR_CODES } = require('../errors/codes');

function getKey() {
  return crypto.createHash('sha256').update(env.SLUG_TOKEN_SECRET).digest();
}

function slugifyVi(text) {
  return String(text || 'muc')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'muc';
}

function encodeEntitySlug(name, entityMa) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const enc = Buffer.concat([cipher.update(String(entityMa), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  const token = Buffer.concat([iv, tag, enc]).toString('base64url');
  return `${slugifyVi(name)}~${token}`;
}

function decodeEntitySlug(slug) {
  const raw = String(slug || '');
  const tildeIdx = raw.lastIndexOf('~');
  const tokenPart = tildeIdx >= 0 ? raw.slice(tildeIdx + 1) : raw;
  try {
    const buf = Buffer.from(tokenPart, 'base64url');
    if (buf.length < 29) throw new Error('Token too short');
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const enc = buf.subarray(28);
    const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
    if (!dec) throw new Error('Empty code');
    return dec;
  } catch (_) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Đường dẫn không hợp lệ hoặc không tồn tại');
  }
}

module.exports = { slugifyVi, encodeEntitySlug, decodeEntitySlug };
