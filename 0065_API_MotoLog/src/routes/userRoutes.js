const express = require('express');
const { body, param, query } = require('express-validator');
const userController = require('../controllers/userController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { canManageUsers, adminOnly, adminOrMekanik } = require('../middlewares/roleMiddleware');

const router = express.Router();

const userValidation = [
  body('username').isLength({ min: 3, max: 50 }).withMessage('Username 3-50 karakter'),
  body('email').isEmail().withMessage('Email tidak valid'),
  body('password').optional().isLength({ min: 6 }).withMessage('Password minimal 6 karakter'),
  body('role').isIn(['admin', 'mekanik']).withMessage('Role tidak valid'),
  body('nama_lengkap').isLength({ min: 2, max: 100 }).withMessage('Nama lengkap 2-100 karakter'),
  body('no_telepon').optional().isMobilePhone('id-ID').withMessage('Nomor telepon tidak valid'),
  body('is_active').optional().isBoolean().withMessage('is_active harus boolean'),
];

const updateUserValidation = [
  body('username').optional().isLength({ min: 3, max: 50 }).withMessage('Username 3-50 karakter'),
  body('email').optional().isEmail().withMessage('Email tidak valid'),
  body('role').optional().isIn(['admin', 'mekanik']).withMessage('Role tidak valid'),
  body('nama_lengkap').optional().isLength({ min: 2, max: 100 }).withMessage('Nama lengkap 2-100 karakter'),
  body('no_telepon').optional().isMobilePhone('id-ID').withMessage('Nomor telepon tidak valid'),
  body('is_active').optional().isBoolean().withMessage('is_active harus boolean'),
];

const idParamValidation = [
  param('id').isUUID().withMessage('ID tidak valid'),
];

router.get('/', authMiddleware, canManageUsers, userController.getAllUsers);
router.get('/mekanik', authMiddleware, adminOrMekanik, userController.getMekanikList);
router.get('/:id', authMiddleware, canManageUsers, idParamValidation, userController.getUserById);
router.post('/', authMiddleware, adminOnly, userValidation, userController.createUser);
router.put('/:id', authMiddleware, canManageUsers, idParamValidation, updateUserValidation, userController.updateUser);
router.delete('/:id', authMiddleware, adminOnly, idParamValidation, userController.deleteUser);

module.exports = router;