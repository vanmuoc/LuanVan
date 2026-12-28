const kdlBankService = require('../../services/kdl/kdlBankService');
const { ok, created } = require('../../shared/http/respond');

async function listBankAccounts(req, res) {
  const data = await kdlBankService.listBankAccounts(req.auth.kdl_ma);
  return ok(res, data);
}

async function createPreviewWebhookToken(_req, res) {
  const data = await kdlBankService.createPreviewWebhookToken();
  return ok(res, data);
}

async function createBankAccount(req, res) {
  const data = await kdlBankService.createBankAccount(req.auth.kdl_ma, req.body);
  return created(res, data, 'Đã lưu thông tin tài khoản nhận tiền & cấu hình SePay');
}

async function updateBankAccount(req, res) {
  const { nhgMa, soTaiKhoan } = req.params;
  const data = await kdlBankService.updateBankAccount(req.auth.kdl_ma, nhgMa, soTaiKhoan, req.body);
  return ok(res, data, 'Đã cập nhật thông tin tài khoản nhận tiền & cấu hình SePay');
}

async function deleteBankAccount(req, res) {
  const { nhgMa, soTaiKhoan } = req.params;
  await kdlBankService.deleteBankAccount(req.auth.kdl_ma, nhgMa, soTaiKhoan);
  return ok(res, null, 'Đã xóa tài khoản nhận tiền');
}

module.exports = {
  listBankAccounts,
  createPreviewWebhookToken,
  createBankAccount,
  updateBankAccount,
  deleteBankAccount,
};
