const express = require('express');
const inboxCtrl = require('../../controllers/common/inboxController');
const { validate } = require('../../middlewares/validate');
const { createNotificationUploader, withUpload } = require('../../middlewares/upload');
const { validateSanBroadcast } = require('../../validators/common/reviewNotifyValidator');

const router = express.Router();
const broadcastUp = withUpload(
  createNotificationUploader('notifications').fields([{ name: 'files', maxCount: 5 }, { name: 'images', maxCount: 6 }])
);

router.get('/thong-bao', inboxCtrl.listSan);
router.get('/thong-bao/chua-doc', inboxCtrl.unreadSan);
router.post('/thong-bao/daxem-tat-ca', inboxCtrl.markAllSan);
router.post('/thong-bao/:token/daxem', inboxCtrl.markSan);
router.get('/gui-thong-bao/nguoi-nhan', inboxCtrl.sanRecipients);
router.post('/gui-thong-bao', ...broadcastUp, validate(validateSanBroadcast), inboxCtrl.sanBroadcast);

module.exports = router;
