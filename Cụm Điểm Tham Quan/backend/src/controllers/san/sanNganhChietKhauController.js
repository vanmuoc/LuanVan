const service = require('../../services/san/sanNganhChietKhauService');
const { ok, created } = require('../../shared/http/respond');

async function list(_req, res) {
  return ok(res, await service.listTree());
}

async function create(req, res) {
  return created(res, await service.create(req.body), 'Đã thêm ngành dịch vụ');
}

async function update(req, res) {
  return ok(res, await service.update(req.params.ma, req.body), 'Đã cập nhật ngành dịch vụ');
}

async function remove(req, res) {
  await service.remove(req.params.ma);
  return ok(res, null, 'Đã xóa ngành dịch vụ');
}

async function listChietKhau(req, res) {
  return ok(res, await service.listChietKhau(req.params.ma));
}

async function addChietKhau(req, res) {
  const data = await service.addChietKhau(req.params.ma, req.body.pcks_phantram, req.auth.stmdtdl_ma);
  return created(res, data, 'Đã thêm mốc chiết khấu mới');
}

module.exports = { list, create, update, remove, listChietKhau, addChietKhau };
