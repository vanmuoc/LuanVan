const service = require('../../services/common/publicExploreService');
const { ok, okPage } = require('../../shared/http/respond');

async function getHome(_req, res) {
  const data = await service.getHome();
  return ok(res, data);
}

async function getKhuDuLich(req, res) {
  const { items, meta } = await service.listKhuDuLich(req.query);
  return okPage(res, items, meta);
}

async function getDichVu(req, res) {
  const { items, meta } = await service.listDichVu(req.query);
  return okPage(res, items, meta);
}

async function getDiemThamQuan(req, res) {
  const { items, meta } = await service.listDiemThamQuan(req.query);
  return okPage(res, items, meta);
}

async function getKdlSanPham(req, res) {
  const data = await service.getKdlSanPham(req.params.slug, req.query);
  return ok(res, data);
}

module.exports = { getHome, getKhuDuLich, getDichVu, getDiemThamQuan, getKdlSanPham };
