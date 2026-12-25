const service = require('../../services/kdl/kdlTimeFeeService');
const { ok, created } = require('../../shared/http/respond');

async function listKhungGio(req, res) {
  return ok(res, await service.listKhungGio(req.auth.kdl_ma));
}

async function createKhungGio(req, res) {
  return created(res, await service.createKhungGio(req.auth.kdl_ma, req.body), 'Đã thêm khung giờ phục vụ');
}

async function updateKhungGio(req, res) {
  const data = await service.updateKhungGio(req.auth.kdl_ma, req.params.kgMa, req.body);
  return ok(res, data, 'Đã cập nhật khung giờ phục vụ');
}

async function deleteKhungGio(req, res) {
  const result = await service.deleteKhungGio(req.auth.kdl_ma, req.params.kgMa);
  return ok(res, result, result.message);
}

async function listPhiHuy(req, res) {
  return ok(res, await service.listPhiHuy(req.auth.kdl_ma));
}

async function createPhiHuy(req, res) {
  return created(
    res,
    await service.createPhiHuy(req.auth.kdl_ma, req.body),
    'Đã thêm mốc chính sách phí hủy mới'
  );
}

module.exports = {
  listKhungGio,
  createKhungGio,
  updateKhungGio,
  deleteKhungGio,
  listPhiHuy,
  createPhiHuy,
};
