const {
  throwIfErrors,
  reqStr,
  optStr,
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  validateGps,
  normalizeAccountHolder,
  validateAccountNumber,
} = require('../common/rules');
const { isValidWebhookToken } = require('../../shared/utils/webhookToken');

function validateKdlRegister(body = {}) {
  const errors = [];
  const kdl_ten = reqStr(body.kdl_ten, 'kdl_ten', 'Tên khu du lịch', 100, errors);
  const kdl_mota = optStr(body.kdl_mota, 'kdl_mota', 'Mô tả giới thiệu', 5000, errors);
  const kdl_email = validateEmail(body.kdl_email, 'kdl_email', 'Email đăng nhập KDL', true, errors);
  const mat_khau = validatePassword(body.mat_khau, 'mat_khau', 'Mật khẩu', errors);
  validateConfirmPassword(mat_khau, body.xac_nhan_mat_khau, 'xac_nhan_mat_khau', 'Xác nhận mật khẩu', errors);
  const xa_ma = reqStr(body.xa_ma, 'xa_ma', 'Xã / Phường', 50, errors);
  const dc_mota = reqStr(body.dc_mota, 'dc_mota', 'Địa chỉ chi tiết', 255, errors);
  const dc_gps = validateGps(body.dc_gps, 'dc_gps', 'Tọa độ GPS trên bản đồ', true, errors);
  const kdl_hinhanh_url = optStr(body.kdl_hinhanh_url, 'kdl_hinhanh_url', 'Đường dẫn ảnh đại diện', 1000, errors);
  throwIfErrors(errors);
  return {
    kdl_ten,
    kdl_mota,
    kdl_email,
    mat_khau,
    xa_ma,
    dc_mota,
    dc_gps,
    kdl_hinhanh_url,
    main_image_index: Number.isFinite(Number(body.main_image_index)) ? Number(body.main_image_index) : 0,
  };
}

function validateKdlLogin(body = {}) {
  const errors = [];
  const kdl_email = validateEmail(body.kdl_email, 'kdl_email', 'Email đăng nhập', true, errors);
  const mat_khau = reqStr(body.mat_khau, 'mat_khau', 'Mật khẩu', 200, errors);
  throwIfErrors(errors);
  return { kdl_email, mat_khau };
}

function validateKdlUpdateProfile(body = {}) {
  const errors = [];
  if (body.kdl_email !== undefined) {
    // Email là trường khóa cứng không cho phép sửa theo @forbid
  }
  const kdl_ten = reqStr(body.kdl_ten, 'kdl_ten', 'Tên khu du lịch', 100, errors);
  const kdl_mota = optStr(body.kdl_mota, 'kdl_mota', 'Mô tả giới thiệu', 5000, errors);
  const xa_ma = reqStr(body.xa_ma, 'xa_ma', 'Xã / Phường', 50, errors);
  const dc_mota = reqStr(body.dc_mota, 'dc_mota', 'Địa chỉ chi tiết', 255, errors);
  const dc_gps = validateGps(body.dc_gps, 'dc_gps', 'Tọa độ GPS trên bản đồ', true, errors);
  throwIfErrors(errors);
  return { kdl_ten, kdl_mota, xa_ma, dc_mota, dc_gps };
}

function validateKdlChangePassword(body = {}) {
  const errors = [];
  const mat_khau_cu = reqStr(body.mat_khau_cu, 'mat_khau_cu', 'Mật khẩu hiện tại', 200, errors);
  const mat_khau_moi = validatePassword(body.mat_khau_moi, 'mat_khau_moi', 'Mật khẩu mới', errors);
  validateConfirmPassword(mat_khau_moi, body.xac_nhan_mat_khau, 'xac_nhan_mat_khau', 'Xác nhận mật khẩu mới', errors);
  throwIfErrors(errors);
  return { mat_khau_cu, mat_khau_moi };
}

function validateKdlBankAccount(body = {}) {
  const errors = [];
  const nhg_ma = reqStr(body.nhg_ma, 'nhg_ma', 'Ngân hàng', 50, errors);
  const ttnt_kdl_sotaikhoan = validateAccountNumber(
    body.ttnt_kdl_sotaikhoan,
    'ttnt_kdl_sotaikhoan',
    'Số tài khoản',
    errors
  );
  const ttnt_kdl_tenchutaikhoan = normalizeAccountHolder(
    body.ttnt_kdl_tenchutaikhoan,
    'ttnt_kdl_tenchutaikhoan',
    'Tên chủ tài khoản',
    errors
  );
  const ttnt_kdl_macdinh = Boolean(
    body.ttnt_kdl_macdinh === true || body.ttnt_kdl_macdinh === 'true' || body.ttnt_kdl_macdinh === 1
  );
  const webhook_secret_raw =
    body.ttnt_kdl_webhook_secret !== undefined && body.ttnt_kdl_webhook_secret !== null
      ? String(body.ttnt_kdl_webhook_secret).trim()
      : '';
  if (webhook_secret_raw && webhook_secret_raw.length < 6) {
    errors.push({
      field: 'ttnt_kdl_webhook_secret',
      message: 'Mã bảo mật Webhook Secret phải có ít nhất 6 ký tự',
    });
  }
  const webhook_token_raw =
    body.ttnt_kdl_webhook_token !== undefined && body.ttnt_kdl_webhook_token !== null
      ? String(body.ttnt_kdl_webhook_token).trim()
      : '';
  if (webhook_token_raw && !isValidWebhookToken(webhook_token_raw)) {
    errors.push({
      field: 'ttnt_kdl_webhook_token',
      message: 'Đường link Webhook không hợp lệ, vui lòng tải lại form để lấy link mới',
    });
  }
  throwIfErrors(errors);
  return {
    nhg_ma,
    ttnt_kdl_sotaikhoan,
    ttnt_kdl_tenchutaikhoan,
    ttnt_kdl_macdinh,
    ttnt_kdl_webhook_secret: webhook_secret_raw || null,
    ttnt_kdl_webhook_token: webhook_token_raw || null,
  };
}

module.exports = {
  validateKdlRegister,
  validateKdlLogin,
  validateKdlUpdateProfile,
  validateKdlChangePassword,
  validateKdlBankAccount,
};
