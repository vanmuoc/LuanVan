const express = require('express');
const danhMucChungRoutes = require('./common/danhMucChungRoutes');
const publicDetailRoutes = require('./common/publicDetailRoutes');
const publicExploreRoutes = require('./common/publicExploreRoutes');
const publicVoucherRoutes = require('./common/publicVoucherRoutes');
const publicReviewRoutes = require('./common/publicReviewRoutes');
const sepayWebhookRoutes = require('./common/sepayWebhookRoutes');
const { khAuthPublicRoutes, khProtectedRoutes } = require('./kh/khachHangRoutes');
const { kdlAuthPublicRoutes, kdlProtectedRoutes } = require('./kdl/khuDuLichRoutes');
const { sanAuthPublicRoutes, sanProtectedRoutes } = require('./san/sanRoutes');
const { optionalVerifyToken } = require('../middlewares/auth');
const { ok } = require('../shared/http/respond');

const router = express.Router();

router.get('/health', (_req, res) => ok(res, { status: 'ok', timestamp: new Date().toISOString() }));

// Nhánh công khai & xác thực (/api/public/*)
router.use('/public/danh-muc', danhMucChungRoutes);
router.use('/public/chi-tiet', optionalVerifyToken, publicDetailRoutes);
router.use('/public/kham-pha', publicExploreRoutes);
router.use('/public/ma-giam-gia', optionalVerifyToken, publicVoucherRoutes);
router.use('/public/danh-gia', publicReviewRoutes);
router.use('/public/webhooks/sepay', sepayWebhookRoutes);
router.use('/public/auth/kh', khAuthPublicRoutes);
router.use('/public/auth/kdl', kdlAuthPublicRoutes);
router.use('/public/auth/san', sanAuthPublicRoutes);

// 3 nhánh bảo vệ theo vai trò (/api/kh/*, /api/kdl/*, /api/san/*)
router.use('/kh', khProtectedRoutes);
router.use('/kdl', kdlProtectedRoutes);
router.use('/san', sanProtectedRoutes);

module.exports = router;
