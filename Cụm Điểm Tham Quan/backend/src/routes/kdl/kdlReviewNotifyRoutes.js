const express = require('express');
const reviewCtrl = require('../../controllers/common/reviewController');
const inboxCtrl = require('../../controllers/common/inboxController');
const { validate } = require('../../middlewares/validate');
const { createNotificationUploader, withUpload } = require('../../middlewares/upload');
const { validateReviewReply, validateKdlBroadcast } = require('../../validators/common/reviewNotifyValidator');

const router = express.Router();
const broadcastUp = withUpload(
  createNotificationUploader('notifications').fields([{ name: 'files', maxCount: 5 }, { name: 'images', maxCount: 6 }])
);

router.get('/danh-gia', reviewCtrl.kdlList);
router.post('/danh-gia/:token/phan-hoi', validate(validateReviewReply), reviewCtrl.kdlReply);
router.get('/thong-bao', inboxCtrl.listKdl);
router.get('/thong-bao/chua-doc', inboxCtrl.unreadKdl);
router.post('/thong-bao/daxem-tat-ca', inboxCtrl.markAllKdl);
router.post('/thong-bao/:token/daxem', inboxCtrl.markKdl);
router.get('/thong-bao-khach/nguoi-nhan', inboxCtrl.kdlAudience);
router.post('/thong-bao-khach', ...broadcastUp, validate(validateKdlBroadcast), inboxCtrl.kdlBroadcast);

module.exports = router;
