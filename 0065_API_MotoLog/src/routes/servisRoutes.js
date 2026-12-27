const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const servisController = require('../controllers/servisController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { canManageServis, adminOnly, adminOrMekanik, mekanikOnly, pelangganOnly } = require('../middlewares/roleMiddleware');

const router = express.Router();

function uniqueParts(items) {
  return Array.isArray(items) && new Set(items.map((item) => item.sparepart_id)).size === items.length;
}

function validateInput(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  return res.status(400).json({
    success: false,
    message: errors.array()[0].msg,
    code: 'VALIDATION_ERROR',
  });
}

const servisValidation = [
  body('kendaraan_id').isUUID().withMessage('Kendaraan ID tidak valid'),
  body('mekanik_id').optional().isUUID().withMessage('Mekanik ID tidak valid'),
  body('keluhan').isLength({ min: 5, max: 2000 }).withMessage('Keluhan 5-2000 karakter'),
  body('tanggal_masuk').optional().isISO8601().withMessage('Tanggal masuk tidak valid'),
  body('km_saat_servis').optional().isInt({ min: 0 }).withMessage('Kilometer servis tidak valid'),
  body('biaya_jasa').optional().isFloat({ min: 0 }).withMessage('Biaya jasa tidak boleh negatif'),
  body('diagnosa').optional().isLength({ max: 2000 }).withMessage('Diagnosa maksimal 2000 karakter'),
  body('catatan').optional().isLength({ max: 1000 }).withMessage('Catatan maksimal 1000 karakter'),
  body('detail_servis').optional().isArray().withMessage('Detail servis harus array'),
  body('detail_servis.*.sparepart_id').isUUID().withMessage('Sparepart ID tidak valid'),
  body('detail_servis.*.jumlah').isInt({ min: 1 }).withMessage('Jumlah minimal 1'),
  body('detail_servis.*.harga_satuan').optional().isFloat({ min: 0, max: 9999999999.99 }).withMessage('Harga satuan tidak valid'),
  body('detail_servis').optional().custom(uniqueParts).withMessage('Sparepart tidak boleh berulang'),
];

const updateServisValidation = [
  body('keluhan').optional().isLength({ min: 5, max: 2000 }).withMessage('Keluhan 5-2000 karakter'),
  body('tanggal_masuk').optional().isISO8601().withMessage('Tanggal masuk tidak valid'),
  body('km_saat_servis').optional().isInt({ min: 0 }).withMessage('Kilometer servis tidak valid'),
  body('biaya_jasa').optional().isFloat({ min: 0 }).withMessage('Biaya jasa tidak boleh negatif'),
  body('status').optional().isIn(['menunggu', 'proses', 'selesai', 'diambil', 'batal']).withMessage('Status tidak valid'),
  body('diagnosa').optional().isLength({ max: 2000 }).withMessage('Diagnosa maksimal 2000 karakter'),
  body('catatan').optional().isLength({ max: 1000 }).withMessage('Catatan maksimal 1000 karakter'),
  body('mekanik_id').optional().isUUID().withMessage('Mekanik ID tidak valid'),
  body('detail_servis').optional().isArray().withMessage('Detail servis harus array'),
  body('detail_servis.*.sparepart_id').isUUID().withMessage('Sparepart ID tidak valid'),
  body('detail_servis.*.jumlah').isInt({ min: 1 }).withMessage('Jumlah minimal 1'),
  body('detail_servis.*.harga_satuan').optional().isFloat({ min: 0, max: 9999999999.99 }).withMessage('Harga satuan tidak valid'),
  body('detail_servis').optional().custom(uniqueParts).withMessage('Sparepart tidak boleh berulang'),
];

const statusValidation = [
  body('status').isIn(['menunggu', 'proses', 'selesai', 'diambil', 'batal']).withMessage('Status tidak valid'),
];

const idParamValidation = [
  param('id').isUUID().withMessage('ID tidak valid'),
];

router.get('/me', authMiddleware, pelangganOnly, servisController.getMyServis);
router.get('/mekanik/saya', authMiddleware, mekanikOnly, servisController.getMyAssignedServis);
router.get('/mekanik/ringkasan', authMiddleware, mekanikOnly, servisController.getMyMechanicStats);
router.get('/', authMiddleware, adminOrMekanik, servisController.getAllServis);
router.get('/stats', authMiddleware, adminOrMekanik, servisController.getServisStats);
router.get('/:id', authMiddleware, adminOrMekanik, idParamValidation, servisController.getServisById);
router.post('/', authMiddleware, adminOnly, servisValidation, validateInput, servisController.createServis);
router.put('/:id', authMiddleware, canManageServis, idParamValidation, updateServisValidation, validateInput, servisController.updateServis);
router.patch('/:id/status', authMiddleware, canManageServis, idParamValidation, statusValidation, validateInput, servisController.updateStatus);
router.delete('/:id', authMiddleware, adminOnly, idParamValidation, servisController.deleteServis);

module.exports = router;
