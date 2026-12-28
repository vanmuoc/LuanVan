const express = require('express');
const ctrl = require('../../controllers/san/sanController');
const { validate } = require('../../middlewares/validate');
const { validateSanBankAccount } = require('../../validators/san/sanAuthValidator');

const router = express.Router();
router.get('/', ctrl.listBankAccounts);
router.post('/webhook-token', ctrl.createPreviewWebhookToken);
router.post('/', validate(validateSanBankAccount), ctrl.createBankAccount);
router.put('/:nhgMa/:soTaiKhoan', validate(validateSanBankAccount), ctrl.updateBankAccount);
router.delete('/:nhgMa/:soTaiKhoan', ctrl.deleteBankAccount);

module.exports = router;
