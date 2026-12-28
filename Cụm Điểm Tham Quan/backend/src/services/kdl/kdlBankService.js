const ttntKdlModel = require('../../models/kdl/thongTinNhanTienKdlModel');
const danhMucChungModel = require('../../models/common/danhMucChungModel');
const sepayWebhookTokenService = require('../common/sepayWebhookTokenService');
const { buildSepayWebhookUrl } = require('../../shared/utils/webhookToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');
const { withTransaction } = require('../../shared/utils/tx');

function enrichWebhookUrl(row) {
  if (!row) return null;
  return {
    ...row,
    webhook_url: buildSepayWebhookUrl(row.ttnt_kdl_webhook_token),
  };
}

async function createPreviewWebhookToken() {
  return sepayWebhookTokenService.issuePreviewWebhook();
}

async function listBankAccounts(kdlMa) {
  const rows = await ttntKdlModel.listByKdlMa(kdlMa);
  return rows.map(enrichWebhookUrl);
}

async function createBankAccount(kdlMa, input) {
  const bank = await danhMucChungModel.findNganHangByMa(input.nhg_ma);
  if (!bank) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Ngân hàng đã chọn không tồn tại');

  if (input.ttnt_kdl_macdinh && !input.ttnt_kdl_webhook_secret) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      422,
      'Chỉ được đặt làm tài khoản nhận tiền mặc định khi đã nhập Mã bảo mật (Webhook Secret) của SePay',
      [
        {
          field: 'ttnt_kdl_webhook_secret',
          message: 'Bắt buộc nhập Webhook Secret SePay trước khi bật tài khoản mặc định',
        },
      ]
    );
  }

  const row = await withTransaction(async (client) => {
    const existing = await ttntKdlModel.findOne(kdlMa, input.nhg_ma, input.ttnt_kdl_sotaikhoan, client);
    if (existing) {
      throw new AppError(ERROR_CODES.DUPLICATE_RESOURCE, 409, 'Tài khoản ngân hàng này đã được khai báo');
    }
    if (input.ttnt_kdl_macdinh) {
      await ttntKdlModel.clearDefault(kdlMa, client);
    }
    const webhookToken = await sepayWebhookTokenService.resolveForCreate(
      input.ttnt_kdl_webhook_token,
      client
    );
    return ttntKdlModel.insertAccount(
      {
        kdl_ma: kdlMa,
        nhg_ma: input.nhg_ma,
        ttnt_kdl_sotaikhoan: input.ttnt_kdl_sotaikhoan,
        ttnt_kdl_tenchutaikhoan: input.ttnt_kdl_tenchutaikhoan,
        ttnt_kdl_macdinh: input.ttnt_kdl_macdinh,
        ttnt_kdl_webhook_token: webhookToken,
        ttnt_kdl_webhook_secret: input.ttnt_kdl_webhook_secret,
      },
      client
    );
  });

  return enrichWebhookUrl(row);
}

async function updateBankAccount(kdlMa, oldNhgMa, oldStk, input) {
  const bank = await danhMucChungModel.findNganHangByMa(input.nhg_ma);
  if (!bank) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Ngân hàng đã chọn không tồn tại');

  const row = await withTransaction(async (client) => {
    const current = await ttntKdlModel.findOne(kdlMa, oldNhgMa, oldStk, client);
    if (!current) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy tài khoản nhận tiền của KDL');

    if (oldNhgMa !== input.nhg_ma || oldStk !== input.ttnt_kdl_sotaikhoan) {
      const dup = await ttntKdlModel.findOne(kdlMa, input.nhg_ma, input.ttnt_kdl_sotaikhoan, client);
      if (dup) throw new AppError(ERROR_CODES.DUPLICATE_RESOURCE, 409, 'Số tài khoản mới đã tồn tại');
    }

    const willHaveSecret = Boolean(input.ttnt_kdl_webhook_secret || current.da_luu_secret);
    if (input.ttnt_kdl_macdinh && !willHaveSecret) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        422,
        'Chỉ được đặt làm tài khoản nhận tiền mặc định khi tài khoản đã lưu Mã bảo mật (Webhook Secret) SePay',
        [
          {
            field: 'ttnt_kdl_webhook_secret',
            message: 'Bắt buộc lưu Webhook Secret SePay trước khi bật tài khoản mặc định',
          },
        ]
      );
    }

    if (input.ttnt_kdl_macdinh) {
      await ttntKdlModel.clearDefault(kdlMa, client);
    }
    return ttntKdlModel.updateAccount(kdlMa, oldNhgMa, oldStk, input, client);
  });

  return enrichWebhookUrl(row);
}

async function deleteBankAccount(kdlMa, nhgMa, soTaiKhoan) {
  const count = await ttntKdlModel.deleteAccount(kdlMa, nhgMa, soTaiKhoan);
  if (!count) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy tài khoản nhận tiền cần xóa');
}

module.exports = {
  listBankAccounts,
  createPreviewWebhookToken,
  createBankAccount,
  updateBankAccount,
  deleteBankAccount,
};
