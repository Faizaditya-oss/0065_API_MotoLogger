const express = require('express');
const { body, validationResult } = require('express-validator');
const authController = require('../controllers/authController');
const { authMiddleware } = require('../middlewares/authMiddleware');

const router = express.Router();

const registerValidation = [
  body('nama').trim().isLength({ min: 2, max: 100 }).withMessage('Nama 2-100 karakter'),
  body('email').trim().isEmail().withMessage('Email tidak valid'),
  body('password').isLength({ min: 6 }).withMessage('Password minimal 6 karakter'),
  body('no_hp').trim().isLength({ min: 8, max: 20 }).withMessage('Nomor telepon 8-20 karakter'),
  body('alamat').trim().notEmpty().withMessage('Alamat wajib diisi'),
];

const loginValidation = [
  body('email').trim().notEmpty().withMessage('Email diperlukan'),
  body('password').notEmpty().withMessage('Password diperlukan'),
];

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validasi gagal',
      code: 'VALIDATION_ERROR',
      errors: errors.array(),
    });
  }
  next();
};

const changePasswordValidation = [
  body('currentPassword').notEmpty().withMessage('Password saat ini diperlukan'),
  body('newPassword').isLength({ min: 6 }).withMessage('Password baru minimal 6 karakter'),
];

router.post('/register', registerValidation, validateRequest, authController.register);
router.post('/login', loginValidation, validateRequest, authController.login);
router.post('/refresh', authController.refreshToken);
router.post('/logout', authController.logout);
router.get('/profile', authMiddleware, authController.getProfile);
router.put('/change-password', authMiddleware, changePasswordValidation, validateRequest, authController.changePassword);

module.exports = router;