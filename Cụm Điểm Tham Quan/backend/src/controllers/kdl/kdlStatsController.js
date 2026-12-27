const service = require('../../services/kdl/kdlStatsService');
const { ok } = require('../../shared/http/respond');

async function dashboard(req, res) {
  return ok(res, await service.dashboard(req.auth.kdl_ma, req.query));
}

module.exports = { dashboard };
