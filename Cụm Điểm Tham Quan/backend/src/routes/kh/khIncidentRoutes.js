const express = require('express');
const ctrl = require('../../controllers/kh/khIncidentController');
const { validate } = require('../../middlewares/validate');
const { createIncidentProofUploader, withUpload } = require('../../middlewares/upload');
const { validateReportIncident, validateRefundDispute } = require('../../validators/common/incidentRefundValidator');

const router = express.Router();
const incidentUp = withUpload(createIncidentProofUploader('incidents').array('hinh_anh', 5));

router.get('/su-co', ctrl.list);
router.post('/su-co', ...incidentUp, validate(validateReportIncident), ctrl.report);
router.post('/hoan-tien/:htToken/xac-nhan', ctrl.confirm);
router.post('/hoan-tien/:htToken/khieu-nai', validate(validateRefundDispute), ctrl.dispute);

module.exports = router;
