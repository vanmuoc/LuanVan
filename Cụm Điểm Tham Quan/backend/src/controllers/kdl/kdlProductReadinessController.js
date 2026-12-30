const service = require('../../services/kdl/kdlProductReadinessService');
const { ok } = require('../../shared/http/respond');

async function get(req, res) {
  const { loai, ma } = req.query || {};
  return ok(res, await service.getReadiness(req.auth.kdl_ma, { loai, ma }));
}

module.exports = { get };
