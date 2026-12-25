const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const kdlModel = require('../../models/kdl/khuDuLichModel');
const kdlMediaModel = require('../../models/kdl/kdlMediaModel');
const danhMucChungModel = require('../../models/common/danhMucChungModel');
const kdlBankService = require('./kdlBankService');
const { unlinkLocalUpload } = require('./kdlMediaService');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');
const { ROLES } = require('../../shared/constants');
const { withTransaction } = require('../../shared/utils/tx');
const { nextCode } = require('../../shared/utils/codeGenerator');
const { encodeEntitySlug } = require('../../shared/utils/slugToken');
const rateLimiter = require('../../shared/utils/rateLimiter');

function signKdlToken(kdlMa) {
  return jwt.sign({ role: ROLES.KDL, kdl_ma: kdlMa }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

function attachSlug(kdl) {
  return kdl ? { ...kdl, kdl_slug: encodeEntitySlug(kdl.kdl_ten, kdl.kdl_ma) } : null;
}

async function register(input, media = {}) {
  const imageLinks = (media.images || []).map((f) => ({
    link: f._publicUrl,
    name: f.originalname || input.kdl_ten,
  }));
  if (!imageLinks.length && input.kdl_hinhanh_url) {
    imageLinks.push({ link: input.kdl_hinhanh_url, name: input.kdl_ten });
  }
  if (imageLinks.length < 1) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Bắt buộc tải lên ít nhất 1 hình ảnh giới thiệu Khu du lịch', [
      { field: 'images', message: 'Cần tối thiểu 1 ảnh giới thiệu Khu du lịch' },
    ]);
  }

  const xa = await danhMucChungModel.findXaByMa(input.xa_ma);
  if (!xa) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Xã / Phường đã chọn không tồn tại');

  const dup = await kdlModel.findByEmail(input.kdl_email);
  if (dup) throw new AppError(ERROR_CODES.DUPLICATE_RESOURCE, 409, 'Email này đã được đăng ký cho Khu du lịch khác');

  const kdl_hashpass = await bcrypt.hash(input.mat_khau, 10);
  const mainIdx = Math.min(Math.max(0, input.main_image_index || 0), imageLinks.length - 1);
  const avatarUrl = media.avatar?._publicUrl || imageLinks[mainIdx].link;
  const videoFiles = media.videos || [];

  const kdl = await withTransaction(async (client) => {
    const dc_ma = await nextCode('DC', 'dia_chi', 'dc_ma', 6, client);
    await kdlModel.insertDiaChi({ dc_ma, dc_mota: input.dc_mota, dc_gps: input.dc_gps, xa_ma: input.xa_ma }, client);

    const kdl_ma = await nextCode('KDL', 'khudulich', 'kdl_ma', 6, client);
    await kdlModel.insertKhuDuLich(
      { kdl_ma, kdl_ten: input.kdl_ten, kdl_mota: input.kdl_mota, kdl_hinhanh: avatarUrl, kdl_email: input.kdl_email, kdl_hashpass, dc_ma },
      client
    );

    let subOrder = 1;
    for (let i = 0; i < imageLinks.length; i += 1) {
      const hsgtkdl_ma = await nextCode('HSGTKDL', 'hinhanhgioithieukdl', 'hsgtkdl_ma', 6, client);
      await kdlMediaModel.insertHinhAnh(
        {
          hsgtkdl_ma,
          hsgtkdl_ten: String(imageLinks[i].name).slice(0, 100),
          hsgtkdl_link: imageLinks[i].link,
          hsgtkdl_thutu: i === mainIdx ? 0 : subOrder++,
          kdl_ma,
        },
        client
      );
    }
    for (let i = 0; i < videoFiles.length; i += 1) {
      const vgtkdl_ma = await nextCode('VGTKDL', 'videogioithieukdl', 'vgtkdl_ma', 6, client);
      await kdlMediaModel.insertVideo(
        {
          vgtkdl_ma,
          vgtkdl_ten: String(videoFiles[i].originalname || `Video ${i + 1}`).slice(0, 100),
          vgtkdl_link: videoFiles[i]._publicUrl,
          vgtkdl_thutu: i,
          kdl_ma,
        },
        client
      );
    }
    return kdlModel.findDetailByMa(kdl_ma, client);
  });

  return { token: signKdlToken(kdl.kdl_ma), kdl: attachSlug(kdl) };
}

async function login({ kdl_email, mat_khau }) {
  rateLimiter.assertNotLocked('KDL', kdl_email);
  const row = await kdlModel.findByEmail(kdl_email);
  const valid = row && row.kdl_hashpass ? await bcrypt.compare(mat_khau, row.kdl_hashpass) : false;
  if (!valid) {
    rateLimiter.recordFailure('KDL', kdl_email);
    throw new AppError(ERROR_CODES.UNAUTHORIZED, 401, 'Email hoặc mật khẩu không chính xác');
  }
  rateLimiter.resetFailures('KDL', kdl_email);
  const detail = await kdlModel.findDetailByMa(row.kdl_ma);
  return { token: signKdlToken(row.kdl_ma), kdl: attachSlug(detail) };
}

async function getFullProfile(kdlMa) {
  const kdl = await kdlModel.findDetailByMa(kdlMa);
  if (!kdl) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy hồ sơ Khu du lịch');
  const [hinh_anh, video, tai_khoan_nhan_tien] = await Promise.all([
    kdlMediaModel.listHinhAnh(kdlMa),
    kdlMediaModel.listVideo(kdlMa),
    kdlBankService.listBankAccounts(kdlMa),
  ]);
  return { kdl: attachSlug(kdl), hinh_anh, video, tai_khoan_nhan_tien };
}

async function updateProfile(kdlMa, input, newAvatarUrl = null) {
  const xa = await danhMucChungModel.findXaByMa(input.xa_ma);
  if (!xa) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Xã / Phường đã chọn không tồn tại');
  const current = await kdlModel.findWithHashByMa(kdlMa);
  if (!current) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy Khu du lịch');

  const updated = await withTransaction(async (client) => {
    await kdlModel.updateDiaChi(current.dc_ma, input, client);
    await kdlModel.updateKhuDuLich(kdlMa, { ...input, kdl_hinhanh: newAvatarUrl }, client);
    return kdlModel.findDetailByMa(kdlMa, client);
  });

  if (newAvatarUrl && current.kdl_hinhanh && current.kdl_hinhanh !== newAvatarUrl) {
    unlinkLocalUpload(current.kdl_hinhanh);
  }
  return attachSlug(updated);
}

async function changePassword(kdlMa, { mat_khau_cu, mat_khau_moi }) {
  const row = await kdlModel.findWithHashByMa(kdlMa);
  if (!row) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy tài khoản Khu du lịch');
  const match = await bcrypt.compare(mat_khau_cu, row.kdl_hashpass || '');
  if (!match) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Mật khẩu hiện tại không chính xác', [
      { field: 'mat_khau_cu', message: 'Mật khẩu hiện tại không chính xác' },
    ]);
  }
  await kdlModel.updatePassword(kdlMa, await bcrypt.hash(mat_khau_moi, 10));
}

module.exports = { register, login, getFullProfile, updateProfile, changePassword };
