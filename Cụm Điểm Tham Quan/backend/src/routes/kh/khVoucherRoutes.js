const express = require('express');
const ctrl = require('../../controllers/kh/khVoucherWalletController');

const router = express.Router();

router.get('/', ctrl.listWallet);
router.post('/luu', ctrl.save);
router.delete('/luu', ctrl.unsave);

module.exports = router;
