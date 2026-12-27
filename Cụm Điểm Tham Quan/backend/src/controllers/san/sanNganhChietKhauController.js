const service = require('../../services/san/sanNganhChietKhauService');
const v = require('../../validators/san/sanCatalogValidator');
const { ok, created } = require('../../shared/http/respond');

async function list(req, res) {
  return ok(res, await service.listTree(v.parseAsOfQuery(req.query.tai_thoi_diem)));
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
  return ok(res, await service.listChietKhau(req.params.ma, v.parseAsOfQuery(req.query.tai_thoi_diem)));
}

async function addChietKhau(req, res) {
  const data = await service.addChietKhau(
    req.params.ma,
    req.body.pcks_phantram,
    req.auth.stmdtdl_ma,
    req.body.pcks_thoidiem
  );
  return created(res, data, 'Đã thêm mốc chiết khấu mới');
}

async function updateChietKhau(req, res) {
  const data = await service.updateChietKhau(req.params.ma, req.query.thoidiem, req.body, req.auth.stmdtdl_ma);
  return ok(res, data, 'Đã cập nhật mốc chiết khấu');
}

async function removeChietKhau(req, res) {
  const data = await service.removeChietKhau(req.params.ma, req.query.thoidiem, req.auth.stmdtdl_ma);
  return ok(res, data, 'Đã hủy mốc chiết khấu');
}

async function previewTacDong(req, res) {
  return ok(res, await service.previewTacDong(req.params.ma));
}

module.exports = {
  list, create, update, remove,
  listChietKhau, previewTacDong, addChietKhau, updateChietKhau, removeChietKhau,
};
