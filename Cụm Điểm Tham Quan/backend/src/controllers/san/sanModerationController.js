const service = require('../../services/san/sanModerationService');
const { ok } = require('../../shared/http/respond');

const hasPageQuery = (q) => Boolean(q?.page || q?.pageSize || q?.trang_thai);

async function listDichVu(req, res) {
  return ok(res, hasPageQuery(req.query) ? await service.listPage('dich-vu', req.query) : await service.list('dich-vu'));
}
async function listDiemThamQuan(req, res) {
  return ok(res, hasPageQuery(req.query) ? await service.listPage('diem-tham-quan', req.query) : await service.list('diem-tham-quan'));
}
async function moderateDichVu(req, res) {
  const data = await service.moderate('dich-vu', req.params.ma, req.body);
  return ok(res, data, data.message);
}
async function moderateDiemThamQuan(req, res) {
  const data = await service.moderate('diem-tham-quan', req.params.ma, req.body);
  return ok(res, data, data.message);
}

module.exports = { listDichVu, listDiemThamQuan, moderateDichVu, moderateDiemThamQuan };
