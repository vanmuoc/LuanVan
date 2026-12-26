const service = require('../../services/kh/lichTrinhService');
const cloneService = require('../../services/kh/lichTrinhCloneService');
const { ok, created } = require('../../shared/http/respond');

async function list(req, res) {
  return ok(res, await service.list(req.auth.kh_ma));
}

async function create(req, res) {
  return created(res, await service.create(req.auth.kh_ma, req.body), 'Đã tạo lịch trình mới');
}

async function update(req, res) {
  const data = await service.update(req.auth.kh_ma, req.params.ltToken, req.body);
  return ok(res, data, 'Đã cập nhật lịch trình');
}

async function remove(req, res) {
  return ok(res, await service.remove(req.auth.kh_ma, req.params.ltToken), 'Đã xóa lịch trình');
}

async function clone(req, res) {
  const data = await cloneService.clone(req.auth.kh_ma, req.params.ltToken, req.body);
  return created(res, data, 'Đã nhân bản lịch trình');
}

async function addItem(req, res) {
  const data = await service.addItem(
    req.auth.kh_ma,
    req.params.ltToken,
    req.params.loai,
    req.params.productSlug,
    req.body
  );
  return created(res, data, 'Đã thêm vào lịch trình');
}

async function updateItem(req, res) {
  const data = await service.updateItem(
    req.auth.kh_ma,
    req.params.ltToken,
    req.params.loai,
    req.params.itemToken,
    req.body
  );
  return ok(res, data, 'Đã cập nhật mục lịch trình');
}

async function removeItem(req, res) {
  const data = await service.removeItem(
    req.auth.kh_ma,
    req.params.ltToken,
    req.params.loai,
    req.params.itemToken
  );
  return ok(res, data, 'Đã xóa mục lịch trình');
}

module.exports = { list, create, update, remove, clone, addItem, updateItem, removeItem };
