const {
  throwIfErrors,
  reqStr,
  validatePhoneVN,
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  validateDateISO,
  normalizeAccountHolder,
  validateAccountNumber,
  parseOptionalBoolean,
} = require('../common/rules');

function validateKhRegister(body = {}) {
  const errors = [];
  const kh_ten = reqStr(body.kh_ten, 'kh_ten', 'Họ và tên', 100, errors);
  const kh_sdt = validatePhoneVN(body.kh_sdt, 'kh_sdt', 'Số điện thoại', errors);
  const mat_khau = validatePassword(body.mat_khau, 'mat_khau', 'Mật khẩu', errors);
  validateConfirmPassword(mat_khau, body.xac_nhan_mat_khau, 'xac_nhan_mat_khau', 'Xác nhận mật khẩu', errors);
  const kh_email = validateEmail(body.kh_email, 'kh_email', 'Email', false, errors);
  const kh_ngaysinh = validateDateISO(body.kh_ngaysinh, 'kh_ngaysinh', 'Ngày sinh', false, errors);
  const kh_gioitinh = parseOptionalBoolean(body.kh_gioitinh);
  throwIfErrors(errors);
  return { kh_ten, kh_sdt, mat_khau, kh_email, kh_ngaysinh, kh_gioitinh };
}

function validateKhLogin(body = {}) {
  const errors = [];
  const kh_sdt = reqStr(body.kh_sdt, 'kh_sdt', 'Số điện thoại', 20, errors);
  const mat_khau = reqStr(body.mat_khau, 'mat_khau', 'Mật khẩu', 200, errors);
  throwIfErrors(errors);
  return { kh_sdt, mat_khau };
}

function validateKhUpdateProfile(body = {}) {
  const errors = [];
  const kh_ten = reqStr(body.kh_ten, 'kh_ten', 'Họ và tên', 100, errors);
  const kh_email = validateEmail(body.kh_email, 'kh_email', 'Email', false, errors);
  const kh_ngaysinh = validateDateISO(body.kh_ngaysinh, 'kh_ngaysinh', 'Ngày sinh', false, errors);
  const kh_gioitinh = parseOptionalBoolean(body.kh_gioitinh);
  throwIfErrors(errors);
  return { kh_ten, kh_email, kh_ngaysinh, kh_gioitinh };
}

function validateKhChangePassword(body = {}) {
  const errors = [];
  const mat_khau_cu = reqStr(body.mat_khau_cu, 'mat_khau_cu', 'Mật khẩu hiện tại', 200, errors);
  const mat_khau_moi = validatePassword(body.mat_khau_moi, 'mat_khau_moi', 'Mật khẩu mới', errors);
  validateConfirmPassword(mat_khau_moi, body.xac_nhan_mat_khau, 'xac_nhan_mat_khau', 'Xác nhận mật khẩu mới', errors);
  throwIfErrors(errors);
  return { mat_khau_cu, mat_khau_moi };
}

function validateKhBankAccount(body = {}) {
  const errors = [];
  const nhg_ma = reqStr(body.nhg_ma, 'nhg_ma', 'Ngân hàng', 50, errors);
  const ttnt_kh_sotaikhoan = validateAccountNumber(
    body.ttnt_kh_sotaikhoan,
    'ttnt_kh_sotaikhoan',
    'Số tài khoản',
    errors
  );
  const ttnt_kh_tenchutaikhoan = normalizeAccountHolder(
    body.ttnt_kh_tenchutaikhoan,
    'ttnt_kh_tenchutaikhoan',
    'Tên chủ tài khoản',
    errors
  );
  const ttnt_kh_macdinh = Boolean(
    body.ttnt_kh_macdinh === true || body.ttnt_kh_macdinh === 'true' || body.ttnt_kh_macdinh === 1
  );
  throwIfErrors(errors);
  return { nhg_ma, ttnt_kh_sotaikhoan, ttnt_kh_tenchutaikhoan, ttnt_kh_macdinh };
}

module.exports = {
  validateKhRegister,
  validateKhLogin,
  validateKhUpdateProfile,
  validateKhChangePassword,
  validateKhBankAccount,
};
