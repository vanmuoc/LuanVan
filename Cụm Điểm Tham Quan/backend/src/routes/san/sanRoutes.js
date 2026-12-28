const express = require('express');
const ctrl = require('../../controllers/san/sanController');
const catalogRouter = require('./sanCatalogRoutes');
const moderationRouter = require('./sanModerationRoutes');
const voucherRouter = require('./sanVoucherRoutes');
const invoiceRouter = require('./sanInvoiceMonitorRoutes');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate } = require('../../middlewares/validate');
const { ROLES } = require('../../shared/constants');
const {
  validateSanLogin,
  validateSanUpdateProfile,
  validateSanChangePassword,
} = require('../../validators/san/sanAuthValidator');

const publicRouter = express.Router();
publicRouter.post('/dang-nhap', validate(validateSanLogin), ctrl.login);

const protectedRouter = express.Router();
protectedRouter.use(verifyToken, requireRole(ROLES.SAN));
protectedRouter.get('/cau-hinh', ctrl.getProfile);
protectedRouter.put('/cau-hinh', validate(validateSanUpdateProfile), ctrl.updateProfile);
protectedRouter.put('/doi-mat-khau', validate(validateSanChangePassword), ctrl.changePassword);
protectedRouter.use('/tai-khoan-nhan-tien', require('./sanBankRoutes'));
protectedRouter.use(catalogRouter);
protectedRouter.use(moderationRouter);
protectedRouter.use('/ma-giam-gia', voucherRouter);
protectedRouter.use('/hoa-don', invoiceRouter);
protectedRouter.use(require('./sanIncidentRoutes'));
protectedRouter.use(require('./sanSubsidyRoutes'));
protectedRouter.use(require('./sanNotifyRoutes'));
protectedRouter.get('/thong-ke', require('../../controllers/san/sanStatsController').dashboard);

module.exports = { sanAuthPublicRoutes: publicRouter, sanProtectedRoutes: protectedRouter };
