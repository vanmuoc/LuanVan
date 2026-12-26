const express = require('express');
const ctrl = require('../../controllers/common/sepayWebhookController');

const router = express.Router();

router.post('/:webhookToken', ctrl.handle);

module.exports = router;
