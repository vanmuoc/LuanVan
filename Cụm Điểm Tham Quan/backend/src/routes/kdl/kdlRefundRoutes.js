const express = require('express');
const ctrl = require('../../controllers/kdl/kdlRefundController');
const { validate } = require('../../middlewares/validate');
const { createIncidentProofUploader, withUpload } = require('../../middlewares/upload');
const { validateRefundProof } = require('../../validators/common/incidentRefundValidator');

const router = express.Router();
const proofUp = withUpload(
  createIncidentProofUploader('incidents-refunds').single('hinhanh'),
  { ht_kdl_hinhanh: 'hinhanh' }
);

router.get('/hoan-tien', ctrl.list);
router.post('/hoan-tien/:htToken/minh-chung', ...proofUp, validate(validateRefundProof), ctrl.saveProof);

module.exports = router;
