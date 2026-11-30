const express = require('express');
const { body, param, query } = require('express-validator');
const pelangganController = require('../controllers/pelangganController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { canManagePelanggan } = require('../middlewares/roleMiddleware');

const router = express.Router();

const pelangganValidation = [
  body('nama_lengkap').isLength({ min: 2, max: 100 }).withMessage('Nama lengkap 2-100 karakter'),
  body('no_telepon').isMobilePhone('id-ID').withMessage('Nomor telepon tidak valid'),
  body('email').optional().isEmail().withMessage('Email tidak valid'),
  body('alamat').optional().isLength({ max: 500 }).withMessage('Alamat maksimal 500 karakter'),
];

const idParamValidation = [
  param('id').isUUID().withMessage('ID tidak valid'),
];

router.get('/', authMiddleware, canManagePelanggan, pelangganController.getAllPelanggan);
router.get('/:id', authMiddleware, canManagePelanggan, idParamValidation, pelangganController.getPelangganById);
router.post('/', authMiddleware, canManagePelanggan, pelangganValidation, pelangganController.createPelanggan);
router.put('/:id', authMiddleware, canManagePelanggan, idParamValidation, pelangganValidation, pelangganController.updatePelanggan);
router.delete('/:id', authMiddleware, canManagePelanggan, idParamValidation, pelangganController.deletePelanggan);

module.exports = router;