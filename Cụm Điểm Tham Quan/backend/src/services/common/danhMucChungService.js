const danhMucChungModel = require('../../models/common/danhMucChungModel');
const nganhDichVuReadModel = require('../../models/common/nganhDichVuReadModel');

async function getDanhMucTinh() {
  return danhMucChungModel.listTinh();
}

async function getDanhMucXa(thMa) {
  const cleanThMa = thMa ? String(thMa).trim() : null;
  return danhMucChungModel.listXaByTinh(cleanThMa);
}

async function getDanhMucNganHang() {
  return danhMucChungModel.listNganHang();
}

async function getDanhMucDoiTuongVe() {
  return danhMucChungModel.listDoiTuongVe();
}

async function getDanhMucLoaiDichVu() {
  return danhMucChungModel.listLoaiDichVu();
}

async function getDanhMucLoaiDiemThamQuan() {
  return danhMucChungModel.listLoaiDiemThamQuan();
}

async function getDanhMucNganhDichVu() {
  return nganhDichVuReadModel.listNganhDichVu();
}

async function getDanhMucPhuongThucThanhToan() {
  return danhMucChungModel.listPhuongThucThanhToan();
}

async function getBootstrapStaticCatalogs() {
  const [tinh, nganhang, doi_tuong_ve, phuongthucthanhtoan, trangthaidon, trangthaiduyet] =
    await Promise.all([
      danhMucChungModel.listTinh(),
      danhMucChungModel.listNganHang(),
      danhMucChungModel.listDoiTuongVe(),
      danhMucChungModel.listPhuongThucThanhToan(),
      danhMucChungModel.listTrangThaiDon(),
      danhMucChungModel.listTrangThaiDuyet(),
    ]);
  return { tinh, nganhang, doi_tuong_ve, phuongthucthanhtoan, trangthaidon, trangthaiduyet };
}

module.exports = {
  getDanhMucTinh,
  getDanhMucXa,
  getDanhMucNganHang,
  getDanhMucDoiTuongVe,
  getDanhMucLoaiDichVu,
  getDanhMucLoaiDiemThamQuan,
  getDanhMucNganhDichVu,
  getDanhMucPhuongThucThanhToan,
  getBootstrapStaticCatalogs,
};
