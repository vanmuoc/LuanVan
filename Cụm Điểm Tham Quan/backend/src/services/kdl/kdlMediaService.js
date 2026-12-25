const fs = require('fs');
const path = require('path');
const env = require('../../config/env');
const kdlMediaModel = require('../../models/kdl/kdlMediaModel');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');
const { withTransaction } = require('../../shared/utils/tx');
const { nextCode } = require('../../shared/utils/codeGenerator');

function unlinkLocalUpload(publicUrl) {
  if (!publicUrl || !String(publicUrl).startsWith('/uploads/')) return;
  const rel = String(publicUrl).replace(/^\/uploads\//, '');
  fs.unlink(path.join(env.UPLOAD_DIR, rel), () => {});
}

async function addMedia(kdlMa, images = [], videos = []) {
  if (!images.length && !videos.length) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Vui lòng chọn ít nhất 1 ảnh hoặc video để tải lên');
  }
  return withTransaction(async (client) => {
    const existingImgs = await kdlMediaModel.listHinhAnh(kdlMa, client);
    const existingVids = await kdlMediaModel.listVideo(kdlMa, client);
    let nextImgOrder = existingImgs.length ? Math.max(...existingImgs.map((x) => x.hsgtkdl_thutu)) + 1 : 0;
    let nextVidOrder = existingVids.length ? Math.max(...existingVids.map((x) => x.vgtkdl_thutu)) + 1 : 0;

    for (const img of images) {
      const hsgtkdl_ma = await nextCode('HSGTKDL', 'hinhanhgioithieukdl', 'hsgtkdl_ma', 6, client);
      await kdlMediaModel.insertHinhAnh(
        {
          hsgtkdl_ma,
          hsgtkdl_ten: String(img.originalname || 'Ảnh giới thiệu').slice(0, 100),
          hsgtkdl_link: img._publicUrl,
          hsgtkdl_thutu: nextImgOrder++,
          kdl_ma: kdlMa,
        },
        client
      );
    }
    for (const vid of videos) {
      const vgtkdl_ma = await nextCode('VGTKDL', 'videogioithieukdl', 'vgtkdl_ma', 6, client);
      await kdlMediaModel.insertVideo(
        {
          vgtkdl_ma,
          vgtkdl_ten: String(vid.originalname || 'Video giới thiệu').slice(0, 100),
          vgtkdl_link: vid._publicUrl,
          vgtkdl_thutu: nextVidOrder++,
          kdl_ma: kdlMa,
        },
        client
      );
    }
    return {
      hinh_anh: await kdlMediaModel.listHinhAnh(kdlMa, client),
      video: await kdlMediaModel.listVideo(kdlMa, client),
    };
  });
}

async function setMainImage(kdlMa, hsgtkdlMa) {
  return withTransaction(async (client) => {
    const target = await kdlMediaModel.setMainHinhAnh(kdlMa, hsgtkdlMa, client);
    if (!target) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy ảnh giới thiệu');
    return kdlMediaModel.listHinhAnh(kdlMa, client);
  });
}

async function removeImage(kdlMa, hsgtkdlMa) {
  const existing = await kdlMediaModel.listHinhAnh(kdlMa);
  if (existing.length <= 1) {
    throw new AppError(ERROR_CODES.CONFLICT, 409, 'Khu du lịch bắt buộc phải giữ lại ít nhất 1 hình ảnh giới thiệu');
  }
  const removed = await kdlMediaModel.deleteHinhAnh(kdlMa, hsgtkdlMa);
  if (!removed) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy hình ảnh cần xóa');
  unlinkLocalUpload(removed.hsgtkdl_link);
}

async function removeVideo(kdlMa, vgtkdlMa) {
  const removed = await kdlMediaModel.deleteVideo(kdlMa, vgtkdlMa);
  if (!removed) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy video cần xóa');
  unlinkLocalUpload(removed.vgtkdl_link);
}

module.exports = {
  unlinkLocalUpload,
  addMedia,
  setMainImage,
  removeImage,
  removeVideo,
};
