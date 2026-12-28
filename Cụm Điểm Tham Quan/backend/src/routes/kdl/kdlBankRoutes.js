const express = require('express');
const bankCtrl = require('../../controllers/kdl/kdlBankController');
const { validate } = require('../../middlewares/validate');
const v = require('../../validators/kdl/kdlAuthValidator');

const router = express.Router();
router.get('/', bankCtrl.listBankAccounts);
router.post('/webhook-token', bankCtrl.createPreviewWebhookToken);
router.post('/', validate(v.validateKdlBankAccount), bankCtrl.createBankAccount);
router.put('/:nhgMa/:soTaiKhoan', validate(v.validateKdlBankAccount), bankCtrl.updateBankAccount);
router.delete('/:nhgMa/:soTaiKhoan', bankCtrl.deleteBankAccount);

module.exports = router;
