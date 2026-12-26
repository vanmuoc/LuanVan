const service = require('../../services/common/sepayWebhookService');
const { ok } = require('../../shared/http/respond');

async function handle(req, res) {
  const data = await service.handle(req.params.webhookToken, req.get('authorization'), req.body);
  return ok(res, data);
}

module.exports = { handle };
