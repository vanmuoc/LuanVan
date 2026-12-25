const service = require('../../services/common/publicDetailService');
const { ok } = require('../../shared/http/respond');

async function khuDuLich(req, res) {
  return ok(res, await service.getKhuDuLich(req.params.slug));
}
async function dichVu(req, res) {
  return ok(res, await service.getDichVu(req.params.slug, req.auth));
}
async function diemThamQuan(req, res) {
  return ok(res, await service.getDiemThamQuan(req.params.slug, req.auth));
}

module.exports = { khuDuLich, dichVu, diemThamQuan };
