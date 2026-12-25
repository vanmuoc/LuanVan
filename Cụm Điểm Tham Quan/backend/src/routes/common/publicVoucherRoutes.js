const express = require('express');
const ctrl = require('../../controllers/kh/khVoucherWalletController');

const router = express.Router();

router.get('/', ctrl.listPublic);

module.exports = router;
