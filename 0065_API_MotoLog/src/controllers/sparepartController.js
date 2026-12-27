const { query } = require('../config/db');

const getAllSparepart = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', kategori = '', is_active } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (search) {
      whereClause += ` AND (kode_sparepart ILIKE $${paramIndex} OR nama_sparepart ILIKE $${paramIndex} OR kategori ILIKE $${paramIndex} OR merk ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (kategori) {
      whereClause += ` AND kategori = $${paramIndex}`;
      params.push(kategori);
      paramIndex++;
    }

    if (is_active !== undefined) {
      whereClause += ` AND is_active = $${paramIndex}`;
      params.push(is_active === 'true');
      paramIndex++;
    } else {
      whereClause += ` AND is_active = true`;
    }

    params.push(limit, offset);

    const countResult = await query(
      `SELECT COUNT(*) FROM sparepart ${whereClause}`,
      params.slice(0, -2)
    );

    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT id, kode_sparepart, nama_sparepart, merk, kategori, harga_beli, harga_jual, stok, satuan, is_active, created_at, updated_at
       FROM sparepart ${whereClause}
       ORDER BY nama_sparepart ASC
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
    console.error('Get all sparepart error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const getSparepartById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      'SELECT id, kode_sparepart, nama_sparepart, merk, kategori, harga_beli, harga_jual, stok, satuan, is_active, created_at, updated_at FROM sparepart WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Sparepart tidak ditemukan',
        code: 'SPAREPART_NOT_FOUND',
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Get sparepart by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const createSparepart = async (req, res) => {
  try {
    const { kode_sparepart, nama_sparepart, merk, kategori, harga_beli, harga_jual, stok, satuan } = req.body;

    const existing = await query(
      'SELECT id FROM sparepart WHERE kode_sparepart = $1',
      [kode_sparepart]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Kode sparepart sudah terdaftar',
        code: 'KODE_EXISTS',
      });
    }

    const result = await query(
      `INSERT INTO sparepart (kode_sparepart, nama_sparepart, merk, kategori, harga_beli, harga_jual, stok, satuan)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, kode_sparepart, nama_sparepart, merk, kategori, harga_beli, harga_jual, stok, satuan, is_active, created_at`,
      [kode_sparepart, nama_sparepart, merk, kategori, harga_beli, harga_jual, stok || 0, satuan || 'pcs']
    );

    res.status(201).json({
      success: true,
      message: 'Sparepart berhasil ditambahkan',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Create sparepart error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const updateSparepart = async (req, res) => {
  try {
    const { id } = req.params;
    const { kode_sparepart, nama_sparepart, merk, kategori, harga_beli, harga_jual, stok, satuan, is_active } = req.body;

    const existing = await query(
      'SELECT id FROM sparepart WHERE kode_sparepart = $1 AND id != $2',
      [kode_sparepart, id]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Kode sparepart sudah digunakan',
        code: 'KODE_EXISTS',
      });
    }

    const result = await query(
      `UPDATE sparepart 
       SET kode_sparepart = $1, nama_sparepart = $2, merk = COALESCE($3, merk), kategori = $4, 
           harga_beli = $5, harga_jual = $6, stok = COALESCE($7, stok), satuan = COALESCE($8, satuan), is_active = $9
       WHERE id = $10
       RETURNING id, kode_sparepart, nama_sparepart, merk, kategori, harga_beli, harga_jual, stok, satuan, is_active, updated_at`,
      [kode_sparepart, nama_sparepart, merk, kategori, harga_beli, harga_jual, stok, satuan, is_active, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Sparepart tidak ditemukan',
        code: 'SPAREPART_NOT_FOUND',
      });
    }

    res.json({
      success: true,
      message: 'Sparepart berhasil diperbarui',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Update sparepart error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const deleteSparepart = async (req, res) => {
  try {
    const { id } = req.params;

    const detailCheck = await query(
      'SELECT COUNT(*) FROM detail_servis WHERE sparepart_id = $1',
      [id]
    );

    if (parseInt(detailCheck.rows[0].count) > 0) {
      const result = await query(
        `UPDATE sparepart SET is_active = false WHERE id = $1 RETURNING id`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Sparepart tidak ditemukan',
          code: 'SPAREPART_NOT_FOUND',
        });
      }

      return res.json({
        success: true,
        message: 'Sparepart dinonaktifkan (soft delete) karena memiliki riwayat penggunaan',
        data: { id: result.rows[0].id, is_active: false },
      });
    }

    const result = await query(
      'DELETE FROM sparepart WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Sparepart tidak ditemukan',
        code: 'SPAREPART_NOT_FOUND',
      });
    }

    res.json({
      success: true,
      message: 'Sparepart berhasil dihapus',
    });
  } catch (error) {
    console.error('Delete sparepart error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const getKategoriList = async (req, res) => {
  try {
    const result = await query(
      `SELECT DISTINCT kategori FROM sparepart WHERE is_active = true AND kategori IS NOT NULL ORDER BY kategori`
    );

    res.json({
      success: true,
      data: result.rows.map(r => r.kategori),
    });
  } catch (error) {
    console.error('Get kategori list error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const updateStok = async (req, res) => {
  try {
    const { id } = req.params;
    const { jumlah, tipe } = req.body;

    if (!['tambah', 'kurang'].includes(tipe)) {
      return res.status(400).json({
        success: false,
        message: 'Tipe harus "tambah" atau "kurang"',
        code: 'INVALID_TIPE',
      });
    }

    const current = await query(
      'SELECT stok FROM sparepart WHERE id = $1',
      [id]
    );

    if (current.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Sparepart tidak ditemukan',
        code: 'SPAREPART_NOT_FOUND',
      });
    }

    const currentStok = parseInt(current.rows[0].stok);
    const newStok = tipe === 'tambah' ? currentStok + parseInt(jumlah) : currentStok - parseInt(jumlah);

    if (newStok < 0) {
      return res.status(400).json({
        success: false,
        message: 'Stok tidak boleh negatif',
        code: 'INVALID_STOK',
      });
    }

    const result = await query(
      'UPDATE sparepart SET stok = $1 WHERE id = $2 RETURNING id, kode_sparepart, nama_sparepart, stok',
      [newStok, id]
    );

    res.json({
      success: true,
      message: `Stok berhasil ${tipe === 'tambah' ? 'ditambah' : 'dikurangi'}`,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Update stok error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

module.exports = {
  getAllSparepart,
  getSparepartById,
  createSparepart,
  updateSparepart,
  deleteSparepart,
  getKategoriList,
  updateStok,
};
