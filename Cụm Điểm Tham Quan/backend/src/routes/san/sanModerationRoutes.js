const express = require('express');
const ctrl = require('../../controllers/san/sanModerationController');
const { validate } = require('../../middlewares/validate');
const v = require('../../validators/san/sanModerationValidator');

const router = express.Router();

router.get('/kiem-duyet/dich-vu', ctrl.listDichVu);
router.post('/kiem-duyet/dich-vu/:ma', validate(v.validateModerate), ctrl.moderateDichVu);
router.get('/kiem-duyet/diem-tham-quan', ctrl.listDiemThamQuan);
router.post('/kiem-duyet/diem-tham-quan/:ma', validate(v.validateModerate), ctrl.moderateDiemThamQuan);

module.exports = router;
