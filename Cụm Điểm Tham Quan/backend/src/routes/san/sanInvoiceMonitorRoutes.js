const express = require('express');
const ctrl = require('../../controllers/san/sanInvoiceMonitorController');

const router = express.Router();

router.get('/bo-loc', ctrl.options);
router.get('/sepay', ctrl.sepay);
router.get('/:hdToken', ctrl.detail);
router.get('/', ctrl.list);

module.exports = router;
