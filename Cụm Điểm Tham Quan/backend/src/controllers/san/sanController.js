const sanService = require('../../services/san/sanService');
const { ok, created } = require('../../shared/http/respond');

async function login(req, res) {
  const data = await sanService.login(req.body);
  return ok(res, data, 'Đăng nhập Admin Sàn thành công');
}

async function getProfile(req, res) {
  const data = await sanService.getProfile(req.auth.stmdtdl_ma);
  return ok(res, data);
}

async function updateProfile(req, res) {
  const data = await sanService.updateProfile(req.auth.stmdtdl_ma, req.body);
  return ok(res, data, 'Cập nhật thông tin Sàn thành công');
}

async function changePassword(req, res) {
  await sanService.changePassword(req.auth.stmdtdl_ma, req.body);
  return ok(res, null, 'Đổi mật khẩu Admin Sàn thành công');
}

async function listBankAccounts(req, res) {
  const data = await sanService.listBankAccounts(req.auth.stmdtdl_ma);
  return ok(res, data);
}

async function createPreviewWebhookToken(_req, res) {
  const data = await sanService.createPreviewWebhookToken();
  return ok(res, data);
}

async function createBankAccount(req, res) {
  const data = await sanService.createBankAccount(req.auth.stmdtdl_ma, req.body);
  return created(res, data, 'Đã lưu thông tin tài khoản nhận tiền Sàn & cấu hình SePay');
}

async function updateBankAccount(req, res) {
  const { nhgMa, soTaiKhoan } = req.params;
  const data = await sanService.updateBankAccount(req.auth.stmdtdl_ma, nhgMa, soTaiKhoan, req.body);
  return ok(res, data, 'Đã cập nhật tài khoản nhận tiền Sàn & cấu hình SePay');
}

async function deleteBankAccount(req, res) {
  const { nhgMa, soTaiKhoan } = req.params;
  await sanService.deleteBankAccount(req.auth.stmdtdl_ma, nhgMa, soTaiKhoan);
  return ok(res, null, 'Đã xóa tài khoản nhận tiền Sàn');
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
