const express = require('express');
const { body, param, query } = require('express-validator');
const servisController = require('../controllers/servisController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { canManageServis, adminOrMekanik } = require('../middlewares/roleMiddleware');

const router = express.Router();

const servisValidation = [
  body('kendaraan_id').isUUID().withMessage('Kendaraan ID tidak valid'),
  body('mekanik_id').optional().isUUID().withMessage('Mekanik ID tidak valid'),
  body('keluhan').isLength({ min: 5, max: 2000 }).withMessage('Keluhan 5-2000 karakter'),
  body('diagnosa').optional().isLength({ max: 2000 }).withMessage('Diagnosa maksimal 2000 karakter'),
  body('catatan').optional().isLength({ max: 1000 }).withMessage('Catatan maksimal 1000 karakter'),
  body('detail_servis').optional().isArray().withMessage('Detail servis harus array'),
  body('detail_servis.*.sparepart_id').optional().isUUID().withMessage('Sparepart ID tidak valid'),
  body('detail_servis.*.jumlah').optional().isInt({ min: 1 }).withMessage('Jumlah minimal 1'),
];

const updateServisValidation = [
  body('status').optional().isIn(['menunggu', 'proses', 'selesai', 'diambil', 'batal']).withMessage('Status tidak valid'),
  body('diagnosa').optional().isLength({ max: 2000 }).withMessage('Diagnosa maksimal 2000 karakter'),
  body('catatan').optional().isLength({ max: 1000 }).withMessage('Catatan maksimal 1000 karakter'),
  body('mekanik_id').optional().isUUID().withMessage('Mekanik ID tidak valid'),
  body('detail_servis').optional().isArray().withMessage('Detail servis harus array'),
  body('detail_servis.*.sparepart_id').optional().isUUID().withMessage('Sparepart ID tidak valid'),
  body('detail_servis.*.jumlah').optional().isInt({ min: 1 }).withMessage('Jumlah minimal 1'),
];

const statusValidation = [
  body('status').isIn(['menunggu', 'proses', 'selesai', 'diambil', 'batal']).withMessage('Status tidak valid'),
];

const idParamValidation = [
  param('id').isUUID().withMessage('ID tidak valid'),
];

router.get('/', authMiddleware, adminOrMekanik, servisController.getAllServis);
router.get('/stats', authMiddleware, adminOrMekanik, servisController.getServisStats);
router.get('/:id', authMiddleware, adminOrMekanik, idParamValidation, servisController.getServisById);
router.post('/', authMiddleware, canManageServis, servisValidation, servisController.createServis);
router.put('/:id', authMiddleware, canManageServis, idParamValidation, updateServisValidation, servisController.updateServis);
router.patch('/:id/status', authMiddleware, canManageServis, idParamValidation, statusValidation, servisController.updateStatus);
router.delete('/:id', authMiddleware, canManageServis, idParamValidation, servisController.deleteServis);

module.exports = router;