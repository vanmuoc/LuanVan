const danhMucChungService = require('../../services/common/danhMucChungService');
const { ok } = require('../../shared/http/respond');

async function getBootstrap(_req, res) {
  const data = await danhMucChungService.getBootstrapStaticCatalogs();
  return ok(res, data);
}

async function getTinh(_req, res) {
  const data = await danhMucChungService.getDanhMucTinh();
  return ok(res, data);
}

async function getXa(req, res) {
  const data = await danhMucChungService.getDanhMucXa(req.query.th_ma);
  return ok(res, data);
}

async function getNganHang(_req, res) {
  const data = await danhMucChungService.getDanhMucNganHang();
  return ok(res, data);
}

async function getDoiTuongVe(_req, res) {
  const data = await danhMucChungService.getDanhMucDoiTuongVe();
  return ok(res, data);
}

async function getLoaiDichVu(_req, res) {
  const data = await danhMucChungService.getDanhMucLoaiDichVu();
  return ok(res, data);
}

async function getLoaiDiemThamQuan(_req, res) {
  const data = await danhMucChungService.getDanhMucLoaiDiemThamQuan();
  return ok(res, data);
}

async function getNganhDichVu(_req, res) {
  const data = await danhMucChungService.getDanhMucNganhDichVu();
  return ok(res, data);
}

async function getPhuongThucThanhToan(_req, res) {
  const data = await danhMucChungService.getDanhMucPhuongThucThanhToan();
  return ok(res, data);
}

module.exports = {
  getBootstrap,
  getTinh,
  getXa,
  getNganHang,
  getDoiTuongVe,
  getLoaiDichVu,
  getLoaiDiemThamQuan,
  getNganhDichVu,
  getPhuongThucThanhToan,
};
