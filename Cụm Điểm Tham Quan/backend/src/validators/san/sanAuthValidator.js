const {
  throwIfErrors,
  reqStr,
  validatePhoneVN,
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  normalizeAccountHolder,
  validateAccountNumber,
} = require('../common/rules');
const { isValidWebhookToken } = require('../../shared/utils/webhookToken');

function validateSanLogin(body = {}) {
  const errors = [];
  const stmdtdl_email = validateEmail(body.stmdtdl_email, 'stmdtdl_email', 'Email Admin Sàn', true, errors);
  const mat_khau = reqStr(body.mat_khau, 'mat_khau', 'Mật khẩu', 200, errors);
  throwIfErrors(errors);
  return { stmdtdl_email, mat_khau };
}

function validateSanUpdateProfile(body = {}) {
  const errors = [];
  const stmdtdl_ten = reqStr(body.stmdtdl_ten, 'stmdtdl_ten', 'Tên sàn thương mại điện tử', 100, errors);
  const stmdtdl_sdt = validatePhoneVN(body.stmdtdl_sdt, 'stmdtdl_sdt', 'Số điện thoại liên hệ Sàn', errors);
  throwIfErrors(errors);
  return { stmdtdl_ten, stmdtdl_sdt };
}

function validateSanChangePassword(body = {}) {
  const errors = [];
  const mat_khau_cu = reqStr(body.mat_khau_cu, 'mat_khau_cu', 'Mật khẩu hiện tại', 200, errors);
  const mat_khau_moi = validatePassword(body.mat_khau_moi, 'mat_khau_moi', 'Mật khẩu mới', errors);
  validateConfirmPassword(mat_khau_moi, body.xac_nhan_mat_khau, 'xac_nhan_mat_khau', 'Xác nhận mật khẩu mới', errors);
  throwIfErrors(errors);
  return { mat_khau_cu, mat_khau_moi };
}

function validateSanBankAccount(body = {}) {
  const errors = [];
  const nhg_ma = reqStr(body.nhg_ma, 'nhg_ma', 'Ngân hàng', 50, errors);
  const ttnt_stmdtdl_sotaikhoan = validateAccountNumber(
    body.ttnt_stmdtdl_sotaikhoan,
    'ttnt_stmdtdl_sotaikhoan',
    'Số tài khoản Sàn',
    errors
  );
  const ttnt_stmdtdl_tentaikhoan = normalizeAccountHolder(
    body.ttnt_stmdtdl_tentaikhoan,
    'ttnt_stmdtdl_tentaikhoan',
    'Tên tài khoản Sàn',
    errors
  );
  const ttnt_stmdtdl_macdinh = Boolean(
    body.ttnt_stmdtdl_macdinh === true ||
      body.ttnt_stmdtdl_macdinh === 'true' ||
      body.ttnt_stmdtdl_macdinh === 1
  );
  const webhook_secret_raw =
    body.ttnt_stmdtdl_webhook_secret !== undefined && body.ttnt_stmdtdl_webhook_secret !== null
      ? String(body.ttnt_stmdtdl_webhook_secret).trim()
      : '';
  if (webhook_secret_raw && webhook_secret_raw.length < 6) {
    errors.push({
      field: 'ttnt_stmdtdl_webhook_secret',
      message: 'Mã bảo mật Webhook Secret phải có ít nhất 6 ký tự',
    });
  }
  const webhook_token_raw =
    body.ttnt_stmdtdl_webhook_token !== undefined && body.ttnt_stmdtdl_webhook_token !== null
      ? String(body.ttnt_stmdtdl_webhook_token).trim()
      : '';
  if (webhook_token_raw && !isValidWebhookToken(webhook_token_raw)) {
    errors.push({
      field: 'ttnt_stmdtdl_webhook_token',
      message: 'Đường link Webhook không hợp lệ, vui lòng tải lại form để lấy link mới',
    });
  }
  throwIfErrors(errors);
  return {
    nhg_ma,
    ttnt_stmdtdl_sotaikhoan,
    ttnt_stmdtdl_tentaikhoan,
    ttnt_stmdtdl_macdinh,
    ttnt_stmdtdl_webhook_secret: webhook_secret_raw || null,
    ttnt_stmdtdl_webhook_token: webhook_token_raw || null,
  };
}

module.exports = {
  validateSanLogin,
  validateSanUpdateProfile,
  validateSanChangePassword,
  validateSanBankAccount,
};
