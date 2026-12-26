const express = require('express');
const ctrl = require('../../controllers/kdl/kdlOrderCheckinController');

const router = express.Router();

router.get('/', ctrl.list);
// Route tĩnh phải khai báo TRƯỚC '/:hdToken' để không bị nuốt mất.
router.get('/ve/:veMa', ctrl.scan);
router.get('/:hdToken', ctrl.detail);
router.post('/check-in', ctrl.checkin);
router.post('/hoan-tac', ctrl.undo);
router.post('/chot-hoan-tat', ctrl.complete);

module.exports = router;
