const express = require('express');
const ctrl = require('../../controllers/san/sanIncidentController');
const { validate } = require('../../middlewares/validate');
const { createIncidentProofUploader, withUpload } = require('../../middlewares/upload');
const {
  validateIncidentDecision, validateRefundProof, validateDisputeResolution,
} = require('../../validators/common/incidentRefundValidator');

const router = express.Router();
const proofUp = withUpload(
  createIncidentProofUploader('incidents-refunds').single('hinhanh'),
  { ht_kdl_hinhanh: 'hinhanh' }
);

router.get('/su-co', ctrl.listIncidents);
router.get('/su-co/:token', ctrl.incidentDetail);
router.post('/su-co/:token/phan-xu', validate(validateIncidentDecision), ctrl.decide);
router.get('/hoan-tien', ctrl.listRefunds);
router.post('/hoan-tien/:htToken/minh-chung', ...proofUp, validate(validateRefundProof), ctrl.saveProof);
router.post('/hoan-tien/:htToken/phan-xu', validate(validateDisputeResolution), ctrl.resolve);
router.get('/tai-khoan', ctrl.lookupAccounts);

module.exports = router;
