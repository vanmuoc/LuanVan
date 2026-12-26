const express = require('express');
const profileCtrl = require('../../controllers/kdl/kdlProfileController');
const bankCtrl = require('../../controllers/kdl/kdlBankController');
const configRouter = require('./kdlConfigRoutes');
const productRouter = require('./kdlProductRoutes');
const voucherRouter = require('./kdlVoucherRoutes');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate } = require('../../middlewares/validate');
const { createImageUploader, createKdlMediaUploader } = require('../../middlewares/upload');
const { ROLES } = require('../../shared/constants');
const v = require('../../validators/kdl/kdlAuthValidator');

const mediaUp = createKdlMediaUploader('kdl');
const avatarUp = createImageUploader('kdl');
const regFields = mediaUp.fields([{ name: 'avatar', maxCount: 1 }, { name: 'images', maxCount: 12 }, { name: 'videos', maxCount: 4 }]);
const medFields = mediaUp.fields([{ name: 'images', maxCount: 12 }, { name: 'videos', maxCount: 4 }]);
const publicRouter = express.Router();
publicRouter.post('/dang-ky', regFields, validate(v.validateKdlRegister), profileCtrl.register);
publicRouter.post('/dang-nhap', validate(v.validateKdlLogin), profileCtrl.login);

const protectedRouter = express.Router();
protectedRouter.use(verifyToken, requireRole(ROLES.KDL));
protectedRouter.get('/ho-so', profileCtrl.getProfile);
protectedRouter.put('/ho-so', avatarUp.single('avatar'), validate(v.validateKdlUpdateProfile), profileCtrl.updateProfile);
protectedRouter.put('/doi-mat-khau', validate(v.validateKdlChangePassword), profileCtrl.changePassword);
protectedRouter.post('/media', medFields, profileCtrl.addMedia);
protectedRouter.put('/media/anh/:hsgtkdlMa/dat-anh-chinh', profileCtrl.setMainImage);
protectedRouter.delete('/media/anh/:hsgtkdlMa', profileCtrl.removeImage);
protectedRouter.delete('/media/video/:vgtkdlMa', profileCtrl.removeVideo);
protectedRouter.get('/tai-khoan-nhan-tien', bankCtrl.listBankAccounts);
protectedRouter.post('/tai-khoan-nhan-tien', validate(v.validateKdlBankAccount), bankCtrl.createBankAccount);
protectedRouter.put('/tai-khoan-nhan-tien/:nhgMa/:soTaiKhoan', validate(v.validateKdlBankAccount), bankCtrl.updateBankAccount);
protectedRouter.delete('/tai-khoan-nhan-tien/:nhgMa/:soTaiKhoan', bankCtrl.deleteBankAccount);
protectedRouter.use(configRouter);
protectedRouter.use(productRouter);
protectedRouter.use('/ma-giam-gia', voucherRouter);
protectedRouter.use('/don-hang', require('./kdlOrderRoutes'));

module.exports = { kdlAuthPublicRoutes: publicRouter, kdlProtectedRoutes: protectedRouter };
