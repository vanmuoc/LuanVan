const fs = require('fs');
const multer = require('multer');
const { AppError } = require('../shared/errors/AppError');
const { ERROR_CODES } = require('../shared/errors/codes');
const { removeSupabaseObjects } = require('../config/supabase');

function cleanupUploadedFiles(req) {
  const files = req?._uploadedFiles;
  if (Array.isArray(files) && files.length) {
    for (const filePath of files) {
      fs.unlink(filePath, () => {});
    }
    req._uploadedFiles = [];
  }
  const storagePaths = req?._uploadedStoragePaths;
  if (Array.isArray(storagePaths) && storagePaths.length) {
    removeSupabaseObjects(storagePaths);
    req._uploadedStoragePaths = [];
  }
}

function notFoundHandler(_req, _res, next) {
  next(new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy đường dẫn API yêu cầu'));
}

function errorHandler(err, req, res, _next) {
  cleanupUploadedFiles(req);

  if (err instanceof AppError) {
    const body = { code: err.code, message: err.message };
    if (err.errors && err.errors.length) body.errors = err.errors;
    return res.status(err.status).json(body);
  }

  if (err instanceof multer.MulterError) {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Dung lượng file tải lên vượt quá giới hạn cho phép'
        : 'Dữ liệu file tải lên không hợp lệ';
    return res.status(422).json({ code: ERROR_CODES.INVALID_FILE, message: msg });
  }

  // Ánh xạ lỗi ràng buộc PostgreSQL sang mã lỗi nghiệp vụ chuẩn
  if (err && err.code === '23505') {
    return res.status(409).json({
      code: ERROR_CODES.DUPLICATE_RESOURCE,
      message: 'Dữ liệu đã tồn tại hoặc bị trùng lặp trên hệ thống',
    });
  }
  if (err && err.code === '23503') {
    return res.status(409).json({
      code: ERROR_CODES.FK_CONSTRAINT,
      message: 'Không thể xóa hoặc thay đổi vì bản ghi đang được dữ liệu khác tham chiếu',
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('[UNHANDLED ERROR]', err?.name, err?.message);
  }
  return res.status(500).json({
    code: ERROR_CODES.INTERNAL_ERROR,
    message: 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau',
  });
}

module.exports = { notFoundHandler, errorHandler, cleanupUploadedFiles };
