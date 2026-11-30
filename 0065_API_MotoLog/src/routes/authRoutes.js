const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authMiddleware } = require('../middlewares/authMiddleware');

const router = express.Router();

const registerValidation = [
  body('username').isLength({ min: 3, max: 50 }).withMessage('Username 3-50 karakter'),
  body('email').isEmail().withMessage('Email tidak valid'),
  body('password').isLength({ min: 6 }).withMessage('Password minimal 6 karakter'),
  body('role').optional().isIn(['admin', 'mekanik']).withMessage('Role tidak valid'),
  body('nama_lengkap').isLength({ min: 2, max: 100 }).withMessage('Nama lengkap 2-100 karakter'),
  body('no_telepon').optional().isMobilePhone('id-ID').withMessage('Nomor telepon tidak valid'),
];

const loginValidation = [
  body('username').notEmpty().withMessage('Username diperlukan'),
  body('password').notEmpty().withMessage('Password diperlukan'),
];

const changePasswordValidation = [
  body('currentPassword').notEmpty().withMessage('Password saat ini diperlukan'),
  body('newPassword').isLength({ min: 6 }).withMessage('Password baru minimal 6 karakter'),
];

router.post('/register', registerValidation, authController.register);
router.post('/login', loginValidation, authController.login);
router.post('/refresh', authController.refreshToken);
router.post('/logout', authController.logout);
router.get('/profile', authMiddleware, authController.getProfile);
router.put('/change-password', authMiddleware, changePasswordValidation, authController.changePassword);

module.exports = router;