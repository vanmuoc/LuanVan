const service = require('../../services/kh/khSocialService');
const { ok } = require('../../shared/http/respond');

async function getInteractions(req, res) {
  const data = await service.getInteractions(req.auth.kh_ma, req.query);
  return ok(res, data);
}

async function getStatus(req, res) {
  const data = await service.getStatus(req.query.type, req.query.slug, req.auth.kh_ma);
  return ok(res, data);
}

async function add(req, res) {
  const data = await service.setInteraction(req.params.type, req.params.slug, req.auth.kh_ma, true);
  return ok(res, data, 'Đã thêm vào danh sách của bạn');
}

async function remove(req, res) {
  const data = await service.setInteraction(req.params.type, req.params.slug, req.auth.kh_ma, false);
  return ok(res, data, 'Đã bỏ khỏi danh sách của bạn');
}

module.exports = { getInteractions, getStatus, add, remove };
