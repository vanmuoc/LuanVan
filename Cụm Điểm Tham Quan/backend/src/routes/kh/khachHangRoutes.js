const express = require('express');
const ctrl = require('../../controllers/kh/khachHangController');
const orderCtrl = require('../../controllers/kh/khOrderController');
const khSocialRoutes = require('./khSocialRoutes');
const khVoucherRoutes = require('./khVoucherRoutes');
const khItineraryRoutes = require('./khItineraryRoutes');
const khOrderRoutes = require('./khOrderRoutes');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate } = require('../../middlewares/validate');
const { ROLES } = require('../../shared/constants');
const {
  validateKhRegister,
  validateKhLogin,
  validateKhUpdateProfile,
  validateKhChangePassword,
  validateKhBankAccount,
} = require('../../validators/kh/khAuthValidator');

const publicRouter = express.Router();
publicRouter.post('/dang-ky', validate(validateKhRegister), ctrl.register);
publicRouter.post('/dang-nhap', validate(validateKhLogin), ctrl.login);
const protectedRouter = express.Router();
protectedRouter.use(verifyToken, requireRole(ROLES.KH));
protectedRouter.use('/tuong-tac', khSocialRoutes);
protectedRouter.use('/kho-ma', khVoucherRoutes);
protectedRouter.use('/lich-trinh', khItineraryRoutes);
protectedRouter.use('/don-hang', khOrderRoutes);
protectedRouter.use(require('./khIncidentRoutes'));
protectedRouter.use(require('./khReviewNotifyRoutes'));
protectedRouter.get('/ve-cua-toi', orderCtrl.myTickets);
protectedRouter.get('/ho-so', ctrl.getProfile);
protectedRouter.put('/ho-so', validate(validateKhUpdateProfile), ctrl.updateProfile);
protectedRouter.put('/doi-mat-khau', validate(validateKhChangePassword), ctrl.changePassword);
protectedRouter.get('/tai-khoan-nhan-tien', ctrl.listBankAccounts);
protectedRouter.post('/tai-khoan-nhan-tien', validate(validateKhBankAccount), ctrl.createBankAccount);
protectedRouter.put('/tai-khoan-nhan-tien/:nhgMa/:soTaiKhoan', validate(validateKhBankAccount), ctrl.updateBankAccount);
protectedRouter.delete('/tai-khoan-nhan-tien/:nhgMa/:soTaiKhoan', ctrl.deleteBankAccount);

module.exports = { khAuthPublicRoutes: publicRouter, khProtectedRoutes: protectedRouter };
