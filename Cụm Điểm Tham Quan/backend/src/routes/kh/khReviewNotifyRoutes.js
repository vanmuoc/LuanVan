const express = require('express');
const reviewCtrl = require('../../controllers/common/reviewController');
const inboxCtrl = require('../../controllers/common/inboxController');
const { validate } = require('../../middlewares/validate');
const { createReviewMediaUploader, withUpload } = require('../../middlewares/upload');
const { validateKhReview } = require('../../validators/common/reviewNotifyValidator');

const router = express.Router();
// [KH-16] mỗi đánh giá chỉ nhận tối đa 1 ảnh + 1 video (cột *_hinhanh / *_video là TEXT)
const reviewUp = withUpload(
  createReviewMediaUploader('reviews').fields([{ name: 'images', maxCount: 1 }, { name: 'videos', maxCount: 1 }]),
  { hinhanh: 'images', video: 'videos' }
);

router.get('/danh-gia/kha-thi', reviewCtrl.khEligibility);
router.post('/danh-gia', ...reviewUp, validate(validateKhReview), reviewCtrl.khCreate);
router.get('/thong-bao', inboxCtrl.listKh);
router.get('/thong-bao/chua-doc', inboxCtrl.unreadKh);
router.post('/thong-bao/daxem-tat-ca', inboxCtrl.markAllKh);
router.post('/thong-bao/:token/daxem', inboxCtrl.markKh);

module.exports = router;
