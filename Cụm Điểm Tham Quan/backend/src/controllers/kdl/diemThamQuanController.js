const service = require('../../services/kdl/diemThamQuanService');
const { ok, created } = require('../../shared/http/respond');
const kdlMa = (req) => req.auth.kdl_ma;

async function list(req, res) {
  const paged = req.query?.page || req.query?.pageSize;
  return ok(res, paged ? await service.listDiemThamQuan(kdlMa(req), req.query) : await service.listDiemThamQuan(kdlMa(req)));
}
async function detail(req, res) {
  return ok(res, await service.getDiemThamQuan(kdlMa(req), req.params.ma));
}
async function create(req, res) {
  return created(res, await service.createDiemThamQuan(kdlMa(req), req.body, req.files), 'Đã thêm điểm tham quan');
}
async function update(req, res) {
  return ok(res, await service.updateDiemThamQuan(kdlMa(req), req.params.ma, req.body, req.files), 'Đã cập nhật điểm tham quan');
}
async function remove(req, res) {
  const data = await service.deleteDiemThamQuan(kdlMa(req), req.params.ma);
  return ok(res, data, data.message);
}
async function addMedia(req, res) {
  return ok(res, await service.addMedia(kdlMa(req), req.params.ma, req.body, req.files), 'Đã thêm ảnh/video');
}
async function removeImage(req, res) {
  const data = await service.removeMedia(kdlMa(req), req.params.ma, 'anh', req.params.itemMa);
  return ok(res, data, data.message);
}
async function removeVideo(req, res) {
  const data = await service.removeMedia(kdlMa(req), req.params.ma, 'video', req.params.itemMa);
  return ok(res, data, data.message);
}
async function listGia(req, res) {
  return ok(res, await service.listGia(kdlMa(req), req.params.ma));
}
async function addGia(req, res) {
  const data = await service.addGia(kdlMa(req), req.params.ma, req.body);
  return created(res, data, data.message);
}
async function listTon(req, res) {
  return ok(res, await service.listTon(kdlMa(req), req.params.ma, req.query));
}
async function addTon(req, res) {
  const data = await service.addTon(kdlMa(req), req.params.ma, req.body);
  return created(res, data, data.message);
}
async function updateKhungGio(req, res) {
  await service.updateKhungGio(kdlMa(req), req.params.ma, req.body.kgpvkdl_ma);
  return ok(res, await service.getDiemThamQuan(kdlMa(req), req.params.ma), 'Đã cập nhật khung giờ');
}
async function updateSoVeToiDa(req, res) {
  await service.updateSoVeToiDa(kdlMa(req), req.params.ma, req.body.sovetoida);
  return ok(res, await service.getDiemThamQuan(kdlMa(req), req.params.ma), 'Đã cập nhật số vé tối đa và đồng bộ tồn vé');
}
async function submitForReview(req, res) {
  const data = await service.submitForReview(kdlMa(req), req.params.ma);
  return ok(res, data, data.message);
}

module.exports = { list, detail, create, update, remove, addMedia, removeImage, removeVideo, listGia, addGia, listTon, addTon, submitForReview, updateKhungGio, updateSoVeToiDa };
