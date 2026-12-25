const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const khachHangModel = require('../../models/kh/khachHangModel');
const ttntKhModel = require('../../models/kh/thongTinNhanTienKhModel');
const danhMucChungModel = require('../../models/common/danhMucChungModel');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');
const { ROLES } = require('../../shared/constants');
const { withTransaction } = require('../../shared/utils/tx');
const { nextCode } = require('../../shared/utils/codeGenerator');
const rateLimiter = require('../../shared/utils/rateLimiter');

function signKhToken(khMa) {
  return jwt.sign({ role: ROLES.KH, kh_ma: khMa }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

async function register(input) {
  const existingPhone = await khachHangModel.findBySdt(input.kh_sdt);
  if (existingPhone) {
    throw new AppError(ERROR_CODES.DUPLICATE_RESOURCE, 409, 'Số điện thoại này đã được đăng ký tài khoản');
  }
  if (input.kh_email) {
    const existingEmail = await khachHangModel.findByEmail(input.kh_email);
    if (existingEmail) {
      throw new AppError(ERROR_CODES.DUPLICATE_RESOURCE, 409, 'Email này đã được sử dụng bởi tài khoản khác');
    }
  }

  const kh_matkhau = await bcrypt.hash(input.mat_khau, 10);
  const user = await withTransaction(async (client) => {
    const kh_ma = await nextCode('KH', 'khachhang', 'kh_ma', 6, client);
    return khachHangModel.insertKhachHang(
      {
        kh_ma,
        kh_ten: input.kh_ten,
        kh_gioitinh: input.kh_gioitinh,
        kh_ngaysinh: input.kh_ngaysinh,
        kh_sdt: input.kh_sdt,
        kh_email: input.kh_email,
        kh_matkhau,
      },
      client
    );
  });

  return { token: signKhToken(user.kh_ma), user };
}

async function login({ kh_sdt, mat_khau }) {
  rateLimiter.assertNotLocked('KH', kh_sdt);
  const row = await khachHangModel.findBySdt(kh_sdt);
  const valid = row && row.kh_matkhau ? await bcrypt.compare(mat_khau, row.kh_matkhau) : false;
  if (!valid) {
    rateLimiter.recordFailure('KH', kh_sdt);
    throw new AppError(ERROR_CODES.UNAUTHORIZED, 401, 'Số điện thoại hoặc mật khẩu không chính xác');
  }
  rateLimiter.resetFailures('KH', kh_sdt);
  const { kh_matkhau: _hidden, ...user } = row;
  return { token: signKhToken(user.kh_ma), user };
}

async function getProfile(khMa) {
  const user = await khachHangModel.findPublicByMa(khMa);
  if (!user) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy hồ sơ khách hàng');
  const tai_khoan_nhan_tien = await ttntKhModel.listByKhMa(khMa);
  return { user, tai_khoan_nhan_tien };
}

async function updateProfile(khMa, input) {
  if (input.kh_email) {
    const dup = await khachHangModel.findByEmail(input.kh_email, khMa);
    if (dup) {
      throw new AppError(ERROR_CODES.DUPLICATE_RESOURCE, 409, 'Email này đã được sử dụng bởi tài khoản khác');
    }
  }
  const updated = await khachHangModel.updateProfile(khMa, input);
  if (!updated) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy hồ sơ khách hàng');
  return updated;
}

async function changePassword(khMa, { mat_khau_cu, mat_khau_moi }) {
  const row = await khachHangModel.findWithHashByMa(khMa);
  if (!row) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy tài khoản khách hàng');
  const match = await bcrypt.compare(mat_khau_cu, row.kh_matkhau || '');
  if (!match) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Mật khẩu hiện tại không chính xác', [
      { field: 'mat_khau_cu', message: 'Mật khẩu hiện tại không chính xác' },
    ]);
  }
  const newHash = await bcrypt.hash(mat_khau_moi, 10);
  await khachHangModel.updatePassword(khMa, newHash);
}

async function listBankAccounts(khMa) {
  return ttntKhModel.listByKhMa(khMa);
}

async function createBankAccount(khMa, input) {
  const bank = await danhMucChungModel.findNganHangByMa(input.nhg_ma);
  if (!bank) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Ngân hàng đã chọn không tồn tại');

  return withTransaction(async (client) => {
    const existing = await ttntKhModel.findOne(khMa, input.nhg_ma, input.ttnt_kh_sotaikhoan, client);
    if (existing) {
      throw new AppError(ERROR_CODES.DUPLICATE_RESOURCE, 409, 'Tài khoản ngân hàng này đã tồn tại trong danh sách');
    }
    const total = await ttntKhModel.countByKhMa(khMa, client);
    const isDefault = total === 0 ? true : input.ttnt_kh_macdinh;
    if (isDefault) await ttntKhModel.clearDefault(khMa, client);
    return ttntKhModel.insertAccount(
      {
        kh_ma: khMa,
        nhg_ma: input.nhg_ma,
        ttnt_kh_sotaikhoan: input.ttnt_kh_sotaikhoan,
        ttnt_kh_tenchutaikhoan: input.ttnt_kh_tenchutaikhoan,
        ttnt_kh_macdinh: isDefault,
      },
      client
    );
  });
}

async function updateBankAccount(khMa, oldNhgMa, oldStk, input) {
  const bank = await danhMucChungModel.findNganHangByMa(input.nhg_ma);
  if (!bank) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Ngân hàng đã chọn không tồn tại');

  return withTransaction(async (client) => {
    const current = await ttntKhModel.findOne(khMa, oldNhgMa, oldStk, client);
    if (!current) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy tài khoản ngân hàng cần cập nhật');
    if (oldNhgMa !== input.nhg_ma || oldStk !== input.ttnt_kh_sotaikhoan) {
      const dup = await ttntKhModel.findOne(khMa, input.nhg_ma, input.ttnt_kh_sotaikhoan, client);
      if (dup) throw new AppError(ERROR_CODES.DUPLICATE_RESOURCE, 409, 'Số tài khoản này đã được lưu trước đó');
    }
    if (input.ttnt_kh_macdinh) await ttntKhModel.clearDefault(khMa, client);
    return ttntKhModel.updateAccount(khMa, oldNhgMa, oldStk, input, client);
  });
}

async function deleteBankAccount(khMa, nhgMa, soTaiKhoan) {
  const deleted = await ttntKhModel.deleteAccount(khMa, nhgMa, soTaiKhoan);
  if (!deleted) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy tài khoản ngân hàng cần xóa');
}

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
  listBankAccounts,
  createBankAccount,
  updateBankAccount,
  deleteBankAccount,
};
