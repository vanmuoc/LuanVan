const service = require('../../services/san/sanStatsService');
const { ok } = require('../../shared/http/respond');

async function dashboard(req, res) {
  return ok(res, await service.dashboard(req.query));
}

module.exports = { dashboard };
