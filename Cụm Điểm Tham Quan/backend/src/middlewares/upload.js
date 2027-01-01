const fs = require('fs');
const path = require('path');
const multer = require('multer');
const env = require('../config/env');
const {
  isSupabaseStorageEnabled,
  uploadBufferToSupabase,
  removeSupabaseObjects,
} = require('../config/supabase');
const { AppError } = require('../shared/errors/AppError');
const { ERROR_CODES } = require('../shared/errors/codes');
const { UPLOAD_LIMITS } = require('../shared/constants');
const { buildStoredFilename, decodeOriginalName } = require('../shared/utils/uploadFiles');

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

const VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov']);

const FILE_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'application/csv',
  'text/plain',
  'application/zip',
  'application/x-zip-compressed',
  'application/octet-stream', // một số trình duyệt gửi octet-stream cho .doc/.xls/.zip/.csv
]);
const FILE_EXTS = new Set(['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt', '.zip']);

function ensureSubDir(subDir) {
  const fullDir = path.join(env.UPLOAD_DIR, subDir);
  fs.mkdirSync(fullDir, { recursive: true });
  return fullDir;
}

function getExt(file) {
  return path.extname(decodeOriginalName(file.originalname) || '').toLowerCase();
}

function isAllowedImage(file) {
  const ext = getExt(file);
  return IMAGE_MIMES.has(file.mimetype) && IMAGE_EXTS.has(ext);
}

function isAllowedVideo(file) {
  const ext = getExt(file);
  return VIDEO_MIMES.has(file.mimetype) && VIDEO_EXTS.has(ext);
}

function isAllowedDoc(file) {
  const ext = getExt(file);
  if (!FILE_EXTS.has(ext)) return false;
  return FILE_MIMES.has(file.mimetype);
}

function buildStorage(subDir, { keepDocOriginalName = false } = {}) {
  if (isSupabaseStorageEnabled()) {
    return multer.memoryStorage();
  }
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, ensureSubDir(subDir)),
    filename: (req, file, cb) => {
      const ext = getExt(file) || '.bin';
      const isDoc = keepDocOriginalName && !IMAGE_EXTS.has(ext) && !VIDEO_EXTS.has(ext);
      const filename = buildStoredFilename(file.originalname, ext, isDoc);
      const fullPath = path.join(env.UPLOAD_DIR, subDir, filename);
      if (!req._uploadedFiles) req._uploadedFiles = [];
      req._uploadedFiles.push(fullPath);
      file._publicUrl = `/uploads/${subDir}/${filename}`;
      file._decodedName = decodeOriginalName(file.originalname) || filename;
      cb(null, filename);
    },
  });
}

async function persistToSupabase(req, subDir, { keepDocOriginalName = false } = {}) {
  const files = collectFiles(req);
  if (!files.length) return;
  if (!req._uploadedStoragePaths) req._uploadedStoragePaths = [];
  const uploadedNow = [];

  try {
    for (const file of files) {
      const ext = getExt(file) || '.bin';
      const isDoc = keepDocOriginalName && !IMAGE_EXTS.has(ext) && !VIDEO_EXTS.has(ext);
      const filename = buildStoredFilename(file.originalname, ext, isDoc);
      const { objectPath, publicUrl } = await uploadBufferToSupabase({
        buffer: file.buffer,
        contentType: file.mimetype || 'application/octet-stream',
        subDir,
        filename,
      });
      uploadedNow.push(objectPath);
      req._uploadedStoragePaths.push(objectPath);
      file._storagePath = objectPath;
      file._publicUrl = publicUrl;
      file._decodedName = decodeOriginalName(file.originalname) || filename;
      // Giải phóng buffer sớm để tiết kiệm RAM trên Render Free
      file.buffer = undefined;
    }
  } catch (err) {
    if (uploadedNow.length) {
      await removeSupabaseObjects(uploadedNow);
      req._uploadedStoragePaths = req._uploadedStoragePaths.filter((p) => !uploadedNow.includes(p));
    }
    throw err;
  }
}

function wrapUploader(instance, subDir, options = {}) {
  if (!isSupabaseStorageEnabled()) return instance;
  const wrap = (method) => (...args) => {
    const multerMw = instance[method](...args);
    return (req, res, next) => {
      multerMw(req, res, (err) => {
        if (err) return next(err);
        enforceTypedSizeLimits(req, res, (sizeErr) => {
          if (sizeErr) return next(sizeErr);
          persistToSupabase(req, subDir, options)
            .then(() => next())
            .catch((upErr) => {
              console.error('[SUPABASE STORAGE] Upload error:', upErr?.message);
              next(new AppError(ERROR_CODES.INTERNAL_ERROR, 502, 'Không thể tải tệp lên kho lưu trữ, vui lòng thử lại'));
            });
        });
      });
    };
  };
  return {
    single: wrap('single'),
    array: wrap('array'),
    fields: wrap('fields'),
    any: wrap('any'),
    none: wrap('none'),
  };
}

function collectFiles(req) {
  if (req.file) return [req.file];
  if (Array.isArray(req.files)) return req.files;
  if (req.files && typeof req.files === 'object') return Object.values(req.files).flat();
  return [];
}

/** Kiểm tra trần dung lượng riêng theo loại file (ảnh 5MB, tài liệu 10MB, video 50MB). */
function enforceTypedSizeLimits(req, _res, next) {
  for (const file of collectFiles(req)) {
    const ext = getExt(file);
    if (IMAGE_EXTS.has(ext) && file.size > UPLOAD_LIMITS.IMAGE_MAX_BYTES) {
      return next(new AppError(ERROR_CODES.INVALID_FILE, 422, 'Dung lượng mỗi ảnh tối đa 5 MB'));
    }
    if (VIDEO_EXTS.has(ext) && file.size > UPLOAD_LIMITS.VIDEO_MAX_BYTES) {
      return next(new AppError(ERROR_CODES.INVALID_FILE, 422, 'Dung lượng mỗi video tối đa 50 MB'));
    }
    if (FILE_EXTS.has(ext) && file.size > UPLOAD_LIMITS.FILE_MAX_BYTES) {
      return next(new AppError(ERROR_CODES.INVALID_FILE, 422, 'Dung lượng mỗi tài liệu tối đa 10 MB'));
    }
  }
  return next();
}

function invalidFile(msg) {
  return new AppError(ERROR_CODES.INVALID_FILE, 422, msg);
}

function createImageUploader(subDir) {
  const instance = multer({
    storage: buildStorage(subDir),
    limits: { fileSize: UPLOAD_LIMITS.IMAGE_MAX_BYTES },
    fileFilter: (_req, file, cb) =>
      isAllowedImage(file)
        ? cb(null, true)
        : cb(invalidFile('Chỉ chấp nhận file hình ảnh (JPG, PNG, WEBP, GIF)')),
  });
  return wrapUploader(instance, subDir);
}

function createMixedUploader(subDir, fieldRules, { keepDocOriginalName = false, maxBytes = UPLOAD_LIMITS.VIDEO_MAX_BYTES } = {}) {
  const instance = multer({
    storage: buildStorage(subDir, { keepDocOriginalName }),
    limits: { fileSize: maxBytes },
    fileFilter: (_req, file, cb) => {
      const kind = fieldRules[file.fieldname];
      if (kind === 'video') {
        return isAllowedVideo(file)
          ? cb(null, true)
          : cb(invalidFile('Chỉ chấp nhận file video (MP4, WEBM, MOV)'));
      }
      if (kind === 'file') {
        return isAllowedDoc(file)
          ? cb(null, true)
          : cb(invalidFile('Chỉ chấp nhận tài liệu (PDF, DOC, DOCX, XLS, XLSX, CSV, TXT, ZIP)'));
      }
      return isAllowedImage(file)
        ? cb(null, true)
        : cb(invalidFile('Chỉ chấp nhận file hình ảnh (JPG, PNG, WEBP, GIF)'));
    },
  });
  return wrapUploader(instance, subDir, { keepDocOriginalName });
}

function createKdlMediaUploader(subDir = 'kdl') {
  return createMixedUploader(subDir, { avatar: 'image', images: 'image', videos: 'video' });
}

function createProductMediaUploader(subDir = 'products') {
  return createMixedUploader(subDir, { images: 'image', videos: 'video' });
}

function createVoucherMediaUploader(subDir = 'vouchers') {
  return createMixedUploader(subDir, { hinhanh: 'image', video: 'video' });
}

function createCatalogIconUploader(subDir = 'catalogs') {
  return createImageUploader(subDir);
}

function createIncidentProofUploader(subDir = 'incidents-refunds') {
  return createImageUploader(subDir);
}

function createReviewMediaUploader(subDir = 'reviews') {
  return createMixedUploader(subDir, { images: 'image', videos: 'video' });
}

function createNotificationUploader(subDir = 'notifications') {
  return createMixedUploader(
    subDir,
    { images: 'image', files: 'file' },
    { keepDocOriginalName: true, maxBytes: UPLOAD_LIMITS.FILE_MAX_BYTES }
  );
}

/** Ánh xạ file đã upload vào req.body theo map { bodyKey: multerFieldName }. */
function mapUploadedToBody(fieldMap = {}) {
  return (req, _res, next) => {
    if (!req.body || typeof req.body !== 'object') req.body = {};
    for (const [bodyKey, fileField] of Object.entries(fieldMap)) {
      const f = req.file && req.file.fieldname === fileField ? req.file : req.files?.[fileField]?.[0];
      if (f?._publicUrl) req.body[bodyKey] = f._publicUrl;
    }
    return next();
  };
}

/** Nối multer + kiểm tra dung lượng theo từng loại file + map body tùy chọn. */
function withUpload(multerMiddleware, fieldMap) {
  const stack = [multerMiddleware, enforceTypedSizeLimits];
  if (fieldMap) stack.push(mapUploadedToBody(fieldMap));
  return stack;
}

module.exports = {
  IMAGE_MIMES,
  IMAGE_EXTS,
  VIDEO_MIMES,
  VIDEO_EXTS,
  FILE_MIMES,
  FILE_EXTS,
  createImageUploader,
  createKdlMediaUploader,
  createProductMediaUploader,
  createVoucherMediaUploader,
  createCatalogIconUploader,
  createIncidentProofUploader,
  createReviewMediaUploader,
  createNotificationUploader,
  enforceTypedSizeLimits,
  mapUploadedToBody,
  withUpload,
};
