const express = require('express');
const { body, param, query } = require('express-validator');
const sparepartController = require('../controllers/sparepartController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { canManageSparepart, adminOrMekanik } = require('../middlewares/roleMiddleware');

const router = express.Router();

const sparepartValidation = [
  body('kode_sparepart').isLength({ min: 1, max: 50 }).withMessage('Kode sparepart 1-50 karakter'),
  body('nama_sparepart').isLength({ min: 1, max: 100 }).withMessage('Nama sparepart 1-100 karakter'),
  body('merk').optional().isLength({ max: 50 }).withMessage('Merk maksimal 50 karakter'),
  body('kategori').optional().isLength({ max: 50 }).withMessage('Kategori maksimal 50 karakter'),
  body('harga_beli').isFloat({ min: 0 }).withMessage('Harga beli harus angka positif'),
  body('harga_jual').isFloat({ min: 0 }).withMessage('Harga jual harus angka positif'),
  body('stok').optional().isInt({ min: 0 }).withMessage('Stok harus angka positif'),
  body('satuan').optional().isLength({ max: 20 }).withMessage('Satuan maksimal 20 karakter'),
];

const updateSparepartValidation = [
  body('kode_sparepart').optional().isLength({ min: 1, max: 50 }).withMessage('Kode sparepart 1-50 karakter'),
  body('nama_sparepart').optional().isLength({ min: 1, max: 100 }).withMessage('Nama sparepart 1-100 karakter'),
  body('merk').optional().isLength({ max: 50 }).withMessage('Merk maksimal 50 karakter'),
  body('kategori').optional().isLength({ max: 50 }).withMessage('Kategori maksimal 50 karakter'),
  body('harga_beli').optional().isFloat({ min: 0 }).withMessage('Harga beli harus angka positif'),
  body('harga_jual').optional().isFloat({ min: 0 }).withMessage('Harga jual harus angka positif'),
  body('stok').optional().isInt({ min: 0 }).withMessage('Stok harus angka positif'),
  body('satuan').optional().isLength({ max: 20 }).withMessage('Satuan maksimal 20 karakter'),
  body('is_active').optional().isBoolean().withMessage('is_active harus boolean'),
];

const stokValidation = [
  body('jumlah').isInt({ min: 1 }).withMessage('Jumlah minimal 1'),
  body('tipe').isIn(['tambah', 'kurang']).withMessage('Tipe harus "tambah" atau "kurang"'),
];

const idParamValidation = [
  param('id').isUUID().withMessage('ID tidak valid'),
];

router.get('/', authMiddleware, adminOrMekanik, sparepartController.getAllSparepart);
router.get('/kategori', authMiddleware, adminOrMekanik, sparepartController.getKategoriList);
router.get('/:id', authMiddleware, adminOrMekanik, idParamValidation, sparepartController.getSparepartById);
router.post('/', authMiddleware, canManageSparepart, sparepartValidation, sparepartController.createSparepart);
router.put('/:id', authMiddleware, canManageSparepart, idParamValidation, updateSparepartValidation, sparepartController.updateSparepart);
router.patch('/:id/stok', authMiddleware, canManageSparepart, idParamValidation, stokValidation, sparepartController.updateStok);
router.delete('/:id', authMiddleware, canManageSparepart, idParamValidation, sparepartController.deleteSparepart);

module.exports = router;