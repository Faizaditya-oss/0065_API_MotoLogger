const express = require('express');
const { body, param, query } = require('express-validator');
const pelangganController = require('../controllers/pelangganController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { adminOnly, pelangganOnly } = require('../middlewares/roleMiddleware');

const router = express.Router();

const pelangganValidation = [
  body('nama_lengkap').isLength({ min: 2, max: 100 }).withMessage('Nama lengkap 2-100 karakter'),
  body('no_telepon').isMobilePhone('id-ID').withMessage('Nomor telepon tidak valid'),
  body('email').optional().isEmail().withMessage('Email tidak valid'),
  body('alamat').isLength({ min: 1, max: 500 }).withMessage('Alamat 1-500 karakter'),
  body('user_id').optional({ nullable: true }).isUUID().withMessage('User ID tidak valid'),
];

const idParamValidation = [
  param('id').isUUID().withMessage('ID tidak valid'),
];

const customerStatusValidation = [
  body('is_active').isBoolean().withMessage('Status aktif harus boolean'),
];

router.get('/me', authMiddleware, pelangganOnly, pelangganController.getMyProfile);
router.get('/', authMiddleware, adminOnly, pelangganController.getAllPelanggan);
router.get('/:id', authMiddleware, adminOnly, idParamValidation, pelangganController.getPelangganById);
router.post('/', authMiddleware, adminOnly, pelangganValidation, pelangganController.createPelanggan);
router.put('/:id', authMiddleware, adminOnly, idParamValidation, pelangganValidation, pelangganController.updatePelanggan);
router.patch('/:id/status', authMiddleware, adminOnly, idParamValidation, customerStatusValidation, pelangganController.setPelangganStatus);
router.delete('/:id', authMiddleware, adminOnly, idParamValidation, pelangganController.deletePelanggan);

module.exports = router;
