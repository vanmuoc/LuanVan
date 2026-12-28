const { generateWebhookToken, buildSepayWebhookUrl } = require('../../shared/utils/webhookToken');
const sepayWebhookModel = require('../../models/common/sepayWebhookModel');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

async function generateUnusedWebhookToken(client = undefined) {
  let token = generateWebhookToken();
  while (await sepayWebhookModel.isWebhookTokenTaken(token, client)) {
    token = generateWebhookToken();
  }
  return token;
}

async function issuePreviewWebhook() {
  const webhook_token = await generateUnusedWebhookToken();
  return { webhook_token, webhook_url: buildSepayWebhookUrl(webhook_token) };
}

async function resolveForCreate(requestedToken, client = undefined) {
  if (!requestedToken) return generateUnusedWebhookToken(client);
  if (await sepayWebhookModel.isWebhookTokenTaken(requestedToken, client)) {
    throw new AppError(
      ERROR_CODES.DUPLICATE_RESOURCE,
      409,
      'Đường link Webhook đã được sử dụng, vui lòng tải lại form để lấy đường link mới'
    );
  }
  return requestedToken;
}

module.exports = { issuePreviewWebhook, resolveForCreate };
