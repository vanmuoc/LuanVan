const crypto = require('crypto');
const env = require('../../config/env');

const WEBHOOK_TOKEN_PATTERN = /^[a-f0-9]{48}$/;

function generateWebhookToken() {
  return crypto.randomBytes(24).toString('hex');
}

function isValidWebhookToken(token) {
  return WEBHOOK_TOKEN_PATTERN.test(String(token || ''));
}

function buildSepayWebhookUrl(token) {
  return `${env.PUBLIC_BASE_URL}/api/public/webhooks/sepay/${token}`;
}

module.exports = {
  generateWebhookToken,
  isValidWebhookToken,
  buildSepayWebhookUrl,
};
