const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const env = require('../../config/env');
const { extractSupabaseObjectPath, removeSupabaseObjects } = require('../../config/supabase');

const SAFE_UPLOAD_PREFIX = '/uploads/';

/**
 * Chuẩn hóa tên file gốc để giữ tên thân thiện khi lưu vào thư mục uploads
 * (chặn ký tự điều khiển, path traversal và giới hạn độ dài).
 */
function sanitizeBaseName(rawName, fallback = 'tai-lieu') {
  const base = path.basename(String(rawName || ''), path.extname(String(rawName || '')));
  const ascii = base
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^[_.-]+|[_.-]+$/g, '')
    .slice(0, 80);
  return ascii || fallback;
}

/** Khắc phục tên file UTF-8 bị Multer 1.4 giải mã nhầm sang latin1. */
function decodeOriginalName(rawName) {
  const str = String(rawName || '');
  if (!str) return '';
  try {
    const decoded = Buffer.from(str, 'latin1').toString('utf8');
    if (decoded.includes('\uFFFD')) return str;
    return /[^\x00-\x7F]/.test(decoded) && /[\u00C0-\u00FF]/.test(str) ? decoded : str;
  } catch {
    return str;
  }
}

function buildStoredFilename(originalName, ext, keepOriginalName = false) {
  const cleanExt = String(ext || '').toLowerCase() || '.bin';
  if (!keepOriginalName) return `${crypto.randomUUID()}${cleanExt}`;
  const shortId = crypto.randomUUID().slice(0, 8);
  const safeBase = sanitizeBaseName(decodeOriginalName(originalName));
  return `${shortId}__${safeBase}${cleanExt}`;
}

/** Tách tên file thân thiện từ URL `/uploads/<dir>/<uuid8>__<ten>.<ext>`. */
function extractOriginalFilename(publicUrl) {
  if (!publicUrl || typeof publicUrl !== 'string') return '';
  const clean = publicUrl.split('?')[0].split('#')[0];
  const base = path.basename(clean);
  const sepIdx = base.indexOf('__');
  return sepIdx > 0 ? base.slice(sepIdx + 2) : base;
}

/** Kiểm tra đường dẫn có nằm trong thư mục UPLOAD_DIR an toàn không (chống path traversal). */
function resolveLocalUploadPath(publicUrl) {
  if (!publicUrl || typeof publicUrl !== 'string' || !publicUrl.startsWith(SAFE_UPLOAD_PREFIX)) return null;
  const rel = publicUrl.slice(SAFE_UPLOAD_PREFIX.length);
  if (!rel || rel.includes('\0')) return null;
  const root = path.resolve(env.UPLOAD_DIR);
  const full = path.resolve(root, rel);
  if (full === root || !full.startsWith(`${root}${path.sep}`)) return null;
  return full;
}

function unlinkLocalUpload(publicUrl) {
  const fullPath = resolveLocalUploadPath(publicUrl);
  if (fullPath) {
    fs.unlink(fullPath, () => {});
    return;
  }
  const objectPath = extractSupabaseObjectPath(publicUrl);
  if (objectPath) {
    removeSupabaseObjects([objectPath]);
  }
}

function unlinkLocalUploads(urls = []) {
  for (const url of urls) unlinkLocalUpload(url);
}

/** Chỉ xóa file cũ khi URL đã thực sự thay đổi sang giá trị khác. */
function unlinkIfReplaced(oldUrl, newUrl) {
  if (oldUrl && oldUrl !== newUrl) unlinkLocalUpload(oldUrl);
}

module.exports = {
  SAFE_UPLOAD_PREFIX,
  sanitizeBaseName,
  decodeOriginalName,
  buildStoredFilename,
  extractOriginalFilename,
  resolveLocalUploadPath,
  unlinkLocalUpload,
  unlinkLocalUploads,
  unlinkIfReplaced,
};
