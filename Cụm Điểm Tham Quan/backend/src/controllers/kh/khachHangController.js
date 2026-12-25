const khachHangService = require('../../services/kh/khachHangService');
const { ok, created } = require('../../shared/http/respond');

async function register(req, res) {
  const data = await khachHangService.register(req.body);
  return created(res, data, 'Đăng ký tài khoản khách hàng thành công');
}

async function login(req, res) {
  const data = await khachHangService.login(req.body);
  return ok(res, data, 'Đăng nhập thành công');
}

async function getProfile(req, res) {
  const data = await khachHangService.getProfile(req.auth.kh_ma);
  return ok(res, data);
}

async function updateProfile(req, res) {
  const data = await khachHangService.updateProfile(req.auth.kh_ma, req.body);
  return ok(res, data, 'Cập nhật hồ sơ cá nhân thành công');
}

async function changePassword(req, res) {
  await khachHangService.changePassword(req.auth.kh_ma, req.body);
  return ok(res, null, 'Đổi mật khẩu thành công');
}

async function listBankAccounts(req, res) {
  const data = await khachHangService.listBankAccounts(req.auth.kh_ma);
  return ok(res, data);
}

async function createBankAccount(req, res) {
  const data = await khachHangService.createBankAccount(req.auth.kh_ma, req.body);
  return created(res, data, 'Thêm tài khoản nhận tiền hoàn thành công');
}

async function updateBankAccount(req, res) {
  const { nhgMa, soTaiKhoan } = req.params;
  const data = await khachHangService.updateBankAccount(req.auth.kh_ma, nhgMa, soTaiKhoan, req.body);
  return ok(res, data, 'Cập nhật tài khoản nhận tiền hoàn thành công');
}

async function deleteBankAccount(req, res) {
  const { nhgMa, soTaiKhoan } = req.params;
  await khachHangService.deleteBankAccount(req.auth.kh_ma, nhgMa, soTaiKhoan);
  return ok(res, null, 'Đã xóa tài khoản nhận tiền hoàn');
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
