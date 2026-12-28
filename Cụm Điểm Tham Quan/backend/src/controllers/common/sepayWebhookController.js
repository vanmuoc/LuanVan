const service = require('../../services/common/sepayWebhookService');
const { ok } = require('../../shared/http/respond');

async function handle(req, res) {
  const auth = {
    authorization: req.get('authorization'),
    signature: req.get('x-sepay-signature'),
    timestamp: req.get('x-sepay-timestamp'),
    rawBody: req.rawBody,
  };
  const data = await service.handle(req.params.webhookToken, auth, req.body);
  return ok(res, data);
}

module.exports = { handle };
