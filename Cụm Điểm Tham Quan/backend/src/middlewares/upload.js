const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const env = require('../config/env');
const { AppError } = require('../shared/errors/AppError');
const { ERROR_CODES } = require('../shared/errors/codes');
const { UPLOAD_LIMITS } = require('../shared/constants');

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);

function ensureSubDir(subDir) {
  const fullDir = path.join(env.UPLOAD_DIR, subDir);
  fs.mkdirSync(fullDir, { recursive: true });
  return fullDir;
}

function buildStorage(subDir) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, ensureSubDir(subDir));
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.bin';
      const filename = `${crypto.randomUUID()}${ext}`;
      const fullPath = path.join(env.UPLOAD_DIR, subDir, filename);
      if (!req._uploadedFiles) req._uploadedFiles = [];
      req._uploadedFiles.push(fullPath);
      file._publicUrl = `/uploads/${subDir}/${filename}`;
      cb(null, filename);
    },
  });
}

function createImageUploader(subDir) {
  return multer({
    storage: buildStorage(subDir),
    limits: { fileSize: UPLOAD_LIMITS.IMAGE_MAX_BYTES },
    fileFilter: (_req, file, cb) => {
      if (!IMAGE_MIMES.has(file.mimetype)) {
        return cb(new AppError(ERROR_CODES.INVALID_FILE, 422, 'Chỉ chấp nhận file hình ảnh (JPG, PNG, WEBP, GIF)'));
      }
      return cb(null, true);
    },
  });
}

function createKdlMediaUploader(subDir = 'kdl') {
  return multer({
    storage: buildStorage(subDir),
    limits: { fileSize: UPLOAD_LIMITS.VIDEO_MAX_BYTES },
    fileFilter: (_req, file, cb) => {
      if (file.fieldname === 'videos') {
        if (!VIDEO_MIMES.has(file.mimetype)) {
          return cb(new AppError(ERROR_CODES.INVALID_FILE, 422, 'Chỉ chấp nhận file video (MP4, WEBM, MOV)'));
        }
        return cb(null, true);
      }
      if (!IMAGE_MIMES.has(file.mimetype)) {
        return cb(new AppError(ERROR_CODES.INVALID_FILE, 422, 'Ảnh tải lên phải có định dạng JPG, PNG, WEBP hoặc GIF'));
      }
      return cb(null, true);
    },
  });
}

module.exports = { createImageUploader, createKdlMediaUploader };
