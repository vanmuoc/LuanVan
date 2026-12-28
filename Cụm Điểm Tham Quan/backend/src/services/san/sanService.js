const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const sanModel = require('../../models/san/sanModel');
const ttntSanModel = require('../../models/san/thongTinNhanTienSanModel');
const danhMucChungModel = require('../../models/common/danhMucChungModel');
const sepayWebhookTokenService = require('../common/sepayWebhookTokenService');
const { buildSepayWebhookUrl } = require('../../shared/utils/webhookToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');
const { ROLES } = require('../../shared/constants');
const { withTransaction } = require('../../shared/utils/tx');
const rateLimiter = require('../../shared/utils/rateLimiter');

function signSanToken(stmdtdlMa) {
  return jwt.sign({ role: ROLES.SAN, stmdtdl_ma: stmdtdlMa }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

function enrichWebhookUrl(row) {
  if (!row) return null;
  return {
    ...row,
    webhook_url: buildSepayWebhookUrl(row.ttnt_stmdtdl_webhook_token),
  };
}

async function createPreviewWebhookToken() {
  return sepayWebhookTokenService.issuePreviewWebhook();
}

async function login({ stmdtdl_email, mat_khau }) {
  rateLimiter.assertNotLocked('SAN', stmdtdl_email);
  const row = await sanModel.findByEmail(stmdtdl_email);
  const valid = row && row.stmdtdl_hashpass ? await bcrypt.compare(mat_khau, row.stmdtdl_hashpass) : false;
  if (!valid) {
    rateLimiter.recordFailure('SAN', stmdtdl_email);
    throw new AppError(ERROR_CODES.UNAUTHORIZED, 401, 'Email hoặc mật khẩu Admin Sàn không chính xác');
  }
  rateLimiter.resetFailures('SAN', stmdtdl_email);
  const { stmdtdl_hashpass: _hidden, ...san } = row;
  return { token: signSanToken(san.stmdtdl_ma), san };
}

async function getProfile(stmdtdlMa) {
  const san = await sanModel.findPublicByMa(stmdtdlMa);
  if (!san) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy thông tin Sàn');
  const banks = await ttntSanModel.listBySanMa(stmdtdlMa);
  return { san, tai_khoan_nhan_tien: banks.map(enrichWebhookUrl) };
}

async function updateProfile(stmdtdlMa, input) {
  const updated = await sanModel.updateProfile(stmdtdlMa, input);
  if (!updated) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy thông tin Sàn');
  return updated;
}

async function changePassword(stmdtdlMa, { mat_khau_cu, mat_khau_moi }) {
  const row = await sanModel.findWithHashByMa(stmdtdlMa);
  if (!row) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy tài khoản Admin Sàn');
  const match = await bcrypt.compare(mat_khau_cu, row.stmdtdl_hashpass || '');
  if (!match) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Mật khẩu hiện tại không chính xác', [
      { field: 'mat_khau_cu', message: 'Mật khẩu hiện tại không chính xác' },
    ]);
  }
  await sanModel.updatePassword(stmdtdlMa, await bcrypt.hash(mat_khau_moi, 10));
}

async function listBankAccounts(stmdtdlMa) {
  const rows = await ttntSanModel.listBySanMa(stmdtdlMa);
  return rows.map(enrichWebhookUrl);
}

async function createBankAccount(stmdtdlMa, input) {
  const bank = await danhMucChungModel.findNganHangByMa(input.nhg_ma);
  if (!bank) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Ngân hàng đã chọn không tồn tại');
  if (input.ttnt_stmdtdl_macdinh && !input.ttnt_stmdtdl_webhook_secret) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      422,
      'Chỉ được đặt làm tài khoản mặc định của Sàn khi đã nhập Mã bảo mật (Webhook Secret) của SePay',
      [{ field: 'ttnt_stmdtdl_webhook_secret', message: 'Bắt buộc nhập Webhook Secret SePay trước khi đặt mặc định' }]
    );
  }

  const row = await withTransaction(async (client) => {
    const existing = await ttntSanModel.findOne(stmdtdlMa, input.nhg_ma, input.ttnt_stmdtdl_sotaikhoan, client);
    if (existing) throw new AppError(ERROR_CODES.DUPLICATE_RESOURCE, 409, 'Tài khoản ngân hàng này của Sàn đã tồn tại');
    if (input.ttnt_stmdtdl_macdinh) await ttntSanModel.clearDefault(stmdtdlMa, client);
    const webhookToken = await sepayWebhookTokenService.resolveForCreate(
      input.ttnt_stmdtdl_webhook_token,
      client
    );
    return ttntSanModel.insertAccount(
      {
        stmdtdl_ma: stmdtdlMa,
        nhg_ma: input.nhg_ma,
        ttnt_stmdtdl_sotaikhoan: input.ttnt_stmdtdl_sotaikhoan,
        ttnt_stmdtdl_tentaikhoan: input.ttnt_stmdtdl_tentaikhoan,
        ttnt_stmdtdl_macdinh: input.ttnt_stmdtdl_macdinh,
        ttnt_stmdtdl_webhook_token: webhookToken,
        ttnt_stmdtdl_webhook_secret: input.ttnt_stmdtdl_webhook_secret,
      },
      client
    );
  });

  return enrichWebhookUrl(row);
}

async function updateBankAccount(stmdtdlMa, oldNhgMa, oldStk, input) {
  const bank = await danhMucChungModel.findNganHangByMa(input.nhg_ma);
  if (!bank) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Ngân hàng đã chọn không tồn tại');

  const row = await withTransaction(async (client) => {
    const current = await ttntSanModel.findOne(stmdtdlMa, oldNhgMa, oldStk, client);
    if (!current) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy tài khoản nhận tiền của Sàn');
    if (oldNhgMa !== input.nhg_ma || oldStk !== input.ttnt_stmdtdl_sotaikhoan) {
      const dup = await ttntSanModel.findOne(stmdtdlMa, input.nhg_ma, input.ttnt_stmdtdl_sotaikhoan, client);
      if (dup) throw new AppError(ERROR_CODES.DUPLICATE_RESOURCE, 409, 'Số tài khoản mới đã tồn tại');
    }
    const willHaveSecret = Boolean(input.ttnt_stmdtdl_webhook_secret || current.da_luu_secret);
    if (input.ttnt_stmdtdl_macdinh && !willHaveSecret) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        422,
        'Chỉ được đặt làm tài khoản mặc định của Sàn khi tài khoản đã lưu Mã bảo mật (Webhook Secret) SePay',
        [{ field: 'ttnt_stmdtdl_webhook_secret', message: 'Bắt buộc lưu Webhook Secret trước khi đặt mặc định' }]
      );
    }
    if (input.ttnt_stmdtdl_macdinh) await ttntSanModel.clearDefault(stmdtdlMa, client);
    return ttntSanModel.updateAccount(stmdtdlMa, oldNhgMa, oldStk, input, client);
  });

  return enrichWebhookUrl(row);
}

async function deleteBankAccount(stmdtdlMa, nhgMa, soTaiKhoan) {
  const count = await ttntSanModel.deleteAccount(stmdtdlMa, nhgMa, soTaiKhoan);
  if (!count) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy tài khoản nhận tiền của Sàn cần xóa');
}

module.exports = {
  login,
  getProfile,
  updateProfile,
  changePassword,
  listBankAccounts,
  createPreviewWebhookToken,
  createBankAccount,
  updateBankAccount,
  deleteBankAccount,
};
