const { query } = require('../config/db');

const getAllPelanggan = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '' } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (search) {
      whereClause += ` AND (nama_lengkap ILIKE $${paramIndex} OR no_telepon ILIKE $${paramIndex} OR email ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    params.push(limit, offset);

    const countResult = await query(
      `SELECT COUNT(*) FROM pelanggan ${whereClause}`,
      params.slice(0, -2)
    );

    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT id, nama_lengkap, no_telepon, email, alamat, created_at, updated_at
       FROM pelanggan ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      params
    );

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get all pelanggan error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const getPelangganById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      'SELECT id, nama_lengkap, no_telepon, email, alamat, created_at, updated_at FROM pelanggan WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pelanggan tidak ditemukan',
        code: 'PELANGGAN_NOT_FOUND',
      });
    }

    const kendaraanResult = await query(
      'SELECT id, merk, model, tahun, nomor_polisi, warna, cc FROM kendaraan WHERE pelanggan_id = $1 ORDER BY created_at DESC',
      [id]
    );

    res.json({
      success: true,
      data: {
        ...result.rows[0],
        kendaraan: kendaraanResult.rows,
      },
    });
  } catch (error) {
    console.error('Get pelanggan by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const createPelanggan = async (req, res) => {
  try {
    const { nama_lengkap, no_telepon, email, alamat } = req.body;

    const existing = await query(
      'SELECT id FROM pelanggan WHERE no_telepon = $1',
      [no_telepon]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Nomor telepon sudah terdaftar',
        code: 'PHONE_EXISTS',
      });
    }

    if (email) {
      const existingEmail = await query(
        'SELECT id FROM pelanggan WHERE email = $1',
        [email]
      );
      if (existingEmail.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Email sudah terdaftar',
          code: 'EMAIL_EXISTS',
        });
      }
    }

    const result = await query(
      `INSERT INTO pelanggan (nama_lengkap, no_telepon, email, alamat)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nama_lengkap, no_telepon, email, alamat, created_at`,
      [nama_lengkap, no_telepon, email, alamat]
    );

    res.status(201).json({
      success: true,
      message: 'Pelanggan berhasil ditambahkan',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Create pelanggan error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const updatePelanggan = async (req, res) => {
  try {
    const { id } = req.params;
    const { nama_lengkap, no_telepon, email, alamat } = req.body;

    const existing = await query(
      'SELECT id FROM pelanggan WHERE no_telepon = $1 AND id != $2',
      [no_telepon, id]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Nomor telepon sudah digunakan',
        code: 'PHONE_EXISTS',
      });
    }

    if (email) {
      const existingEmail = await query(
        'SELECT id FROM pelanggan WHERE email = $1 AND id != $2',
        [email, id]
      );
      if (existingEmail.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Email sudah digunakan',
          code: 'EMAIL_EXISTS',
        });
      }
    }

    const kendaraanCheck = await query(
      'SELECT COUNT(*) FROM kendaraan WHERE pelanggan_id = $1',
      [id]
    );

    const result = await query(
      `UPDATE pelanggan 
       SET nama_lengkap = $1, no_telepon = $2, email = $3, alamat = $4
       WHERE id = $5
       RETURNING id, nama_lengkap, no_telepon, email, alamat, updated_at`,
      [nama_lengkap, no_telepon, email, alamat, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pelanggan tidak ditemukan',
        code: 'PELANGGAN_NOT_FOUND',
      });
    }

    res.json({
      success: true,
      message: 'Pelanggan berhasil diperbarui',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Update pelanggan error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const deletePelanggan = async (req, res) => {
  try {
    const { id } = req.params;

    const kendaraanCheck = await query(
      'SELECT COUNT(*) FROM kendaraan WHERE pelanggan_id = $1',
      [id]
    );

    if (parseInt(kendaraanCheck.rows[0].count) > 0) {
      return res.status(409).json({
        success: false,
        message: 'Tidak dapat menghapus pelanggan yang memiliki data kendaraan',
        code: 'PELANGGAN_HAS_KENDARAAN',
      });
    }

    const servisCheck = await query(
      `SELECT COUNT(*) FROM servis s
       JOIN kendaraan k ON s.kendaraan_id = k.id
       WHERE k.pelanggan_id = $1`,
      [id]
    );

    if (parseInt(servisCheck.rows[0].count) > 0) {
      return res.status(409).json({
        success: false,
        message: 'Tidak dapat menghapus pelanggan yang memiliki riwayat servis',
        code: 'PELANGGAN_HAS_SERVIS',
      });
    }

    const result = await query(
      'DELETE FROM pelanggan WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pelanggan tidak ditemukan',
        code: 'PELANGGAN_NOT_FOUND',
      });
    }

    res.json({
      success: true,
      message: 'Pelanggan berhasil dihapus',
    });
  } catch (error) {
    console.error('Delete pelanggan error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

module.exports = {
  getAllPelanggan,
  getPelangganById,
  createPelanggan,
  updatePelanggan,
  deletePelanggan,
};