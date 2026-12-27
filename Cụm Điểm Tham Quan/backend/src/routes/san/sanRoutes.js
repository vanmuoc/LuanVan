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
  validateSanBankAccount,
} = require('../../validators/san/sanAuthValidator');

const publicRouter = express.Router();
publicRouter.post('/dang-nhap', validate(validateSanLogin), ctrl.login);

const protectedRouter = express.Router();
protectedRouter.use(verifyToken, requireRole(ROLES.SAN));
protectedRouter.get('/cau-hinh', ctrl.getProfile);
protectedRouter.put('/cau-hinh', validate(validateSanUpdateProfile), ctrl.updateProfile);
protectedRouter.put('/doi-mat-khau', validate(validateSanChangePassword), ctrl.changePassword);
protectedRouter.get('/tai-khoan-nhan-tien', ctrl.listBankAccounts);
protectedRouter.post('/tai-khoan-nhan-tien', validate(validateSanBankAccount), ctrl.createBankAccount);
protectedRouter.put('/tai-khoan-nhan-tien/:nhgMa/:soTaiKhoan', validate(validateSanBankAccount), ctrl.updateBankAccount);
protectedRouter.delete('/tai-khoan-nhan-tien/:nhgMa/:soTaiKhoan', ctrl.deleteBankAccount);
protectedRouter.use(catalogRouter);
protectedRouter.use(moderationRouter);
protectedRouter.use('/ma-giam-gia', voucherRouter);
protectedRouter.use('/hoa-don', invoiceRouter);
protectedRouter.use(require('./sanIncidentRoutes'));
protectedRouter.use(require('./sanSubsidyRoutes'));
protectedRouter.use(require('./sanNotifyRoutes'));
protectedRouter.get('/thong-ke', require('../../controllers/san/sanStatsController').dashboard);

module.exports = { sanAuthPublicRoutes: publicRouter, sanProtectedRoutes: protectedRouter };
