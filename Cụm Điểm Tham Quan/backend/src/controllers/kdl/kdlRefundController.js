const service = require('../../services/kdl/kdlRefundService');
const { ok } = require('../../shared/http/respond');

async function list(req, res) {
  return ok(res, await service.listKdlRefunds(req.auth.kdl_ma, req.query));
}

async function saveProof(req, res) {
  const data = await service.saveKdlProof(req.auth.kdl_ma, req.params.htToken, req.body);
  return ok(res, data, 'Đã lưu minh chứng chuyển tiền');
}

module.exports = { list, saveProof };
