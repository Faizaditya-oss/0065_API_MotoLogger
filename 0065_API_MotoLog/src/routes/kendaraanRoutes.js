const express = require('express');
const { body, param, query } = require('express-validator');
const kendaraanController = require('../controllers/kendaraanController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { adminOnly, canManageKendaraan, pelangganOnly } = require('../middlewares/roleMiddleware');

const router = express.Router();

const kendaraanValidation = [
  body('pelanggan_id').isUUID().withMessage('Pelanggan ID tidak valid'),
  body('merk').isLength({ min: 1, max: 50 }).withMessage('Merk 1-50 karakter'),
  body('model').isLength({ min: 1, max: 50 }).withMessage('Model 1-50 karakter'),
  body('tahun').optional().isInt({ min: 1990, max: new Date().getFullYear() + 1 }).withMessage('Tahun tidak valid'),
  body('nomor_polisi').isLength({ min: 1, max: 20 }).withMessage('Nomor polisi 1-20 karakter'),
  body('nomor_rangka').optional().isLength({ max: 50 }).withMessage('Nomor rangka maksimal 50 karakter'),
  body('nomor_mesin').optional().isLength({ max: 50 }).withMessage('Nomor mesin maksimal 50 karakter'),
  body('warna').optional().isLength({ max: 30 }).withMessage('Warna maksimal 30 karakter'),
  body('cc').optional().isInt({ min: 50, max: 2000 }).withMessage('CC tidak valid'),
  body('km_terakhir').optional().isInt({ min: 0 }).withMessage('Kilometer terakhir tidak valid'),
  body('foto').optional({ nullable: true }).isString().isLength({ max: 500 }).withMessage('Path foto maksimal 500 karakter'),
];

const updateKendaraanValidation = [
  body('merk').optional().isLength({ min: 1, max: 50 }).withMessage('Merk 1-50 karakter'),
  body('model').optional().isLength({ min: 1, max: 50 }).withMessage('Model 1-50 karakter'),
  body('tahun').optional().isInt({ min: 1990, max: new Date().getFullYear() + 1 }).withMessage('Tahun tidak valid'),
  body('nomor_polisi').optional().isLength({ min: 1, max: 20 }).withMessage('Nomor polisi 1-20 karakter'),
  body('nomor_rangka').optional().isLength({ max: 50 }).withMessage('Nomor rangka maksimal 50 karakter'),
  body('nomor_mesin').optional().isLength({ max: 50 }).withMessage('Nomor mesin maksimal 50 karakter'),
  body('warna').optional().isLength({ max: 30 }).withMessage('Warna maksimal 30 karakter'),
  body('cc').optional().isInt({ min: 50, max: 2000 }).withMessage('CC tidak valid'),
];

const idParamValidation = [
  param('id').isUUID().withMessage('ID tidak valid'),
];

const pelangganIdParamValidation = [
  param('pelangganId').isUUID().withMessage('Pelanggan ID tidak valid'),
];

router.get('/me', authMiddleware, pelangganOnly, kendaraanController.getMyKendaraan);
router.get('/', authMiddleware, canManageKendaraan, kendaraanController.getAllKendaraan);
router.get('/pelanggan/:pelangganId', authMiddleware, canManageKendaraan, pelangganIdParamValidation, kendaraanController.getKendaraanByPelanggan);
router.get('/:id', authMiddleware, canManageKendaraan, idParamValidation, kendaraanController.getKendaraanById);
router.post('/', authMiddleware, adminOnly, kendaraanValidation, kendaraanController.createKendaraan);
router.put('/:id', authMiddleware, adminOnly, idParamValidation, updateKendaraanValidation, kendaraanController.updateKendaraan);
router.delete('/:id', authMiddleware, adminOnly, idParamValidation, kendaraanController.deleteKendaraan);

module.exports = router;
