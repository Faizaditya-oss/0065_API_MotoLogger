const { query } = require('../config/db');

const getMyProfile = async (req, res) => {
  try {
    const result = await query(
      `SELECT id, user_id, nama_lengkap, no_telepon, email, alamat, is_active, created_at, updated_at
       FROM pelanggan
       WHERE user_id = $1 AND is_active = true`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Profil pelanggan belum terhubung dengan akun ini',
        code: 'CUSTOMER_PROFILE_NOT_FOUND',
      });
    }

    return res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Get own customer profile error:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const getAllPelanggan = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '' } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (search) {
      whereClause += ` AND (p.nama_lengkap ILIKE $${paramIndex} OR p.no_telepon ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    params.push(limit, offset);

    const countResult = await query(
      `SELECT COUNT(*) FROM pelanggan p ${whereClause}`,
      params.slice(0, -2)
    );

    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT p.id, p.user_id, p.nama_lengkap, p.no_telepon, p.email, p.alamat,
              p.created_at, p.updated_at, p.is_active, COUNT(k.id)::INTEGER AS jumlah_kendaraan
       FROM pelanggan p
       LEFT JOIN kendaraan k ON k.pelanggan_id = p.id
       ${whereClause}
       GROUP BY p.id
       ORDER BY p.created_at DESC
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
      'SELECT id, user_id, nama_lengkap, no_telepon, email, alamat, is_active, created_at, updated_at FROM pelanggan WHERE id = $1',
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
    const { nama_lengkap, no_telepon, email, alamat, user_id = null } = req.body;

    if (user_id) {
      const account = await query(
        "SELECT id FROM users WHERE id = $1 AND role = 'pelanggan' AND is_active = true",
        [user_id]
      );
      if (account.rows.length === 0) {
        return res.status(400).json({ success: false, message: 'Akun aplikasi aktif dengan role pelanggan tidak ditemukan', code: 'INVALID_CUSTOMER_USER' });
      }

      const linkedProfile = await query('SELECT id FROM pelanggan WHERE user_id = $1', [user_id]);
      if (linkedProfile.rows.length > 0) {
        return res.status(409).json({ success: false, message: 'Akun tersebut sudah memiliki profil pelanggan. Gunakan profil yang ada.', code: 'CUSTOMER_PROFILE_EXISTS' });
      }
    }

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
      `INSERT INTO pelanggan (user_id, nama_lengkap, no_telepon, email, alamat)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, user_id, nama_lengkap, no_telepon, email, alamat, created_at`,
      [user_id, nama_lengkap, no_telepon, email, alamat]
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

    const result = await query(
      `UPDATE pelanggan 
       SET nama_lengkap = $1, no_telepon = $2, email = $3, alamat = $4, updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING id, user_id, nama_lengkap, no_telepon, email, alamat, is_active, updated_at`,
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

const setPelangganStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;
    const result = await query(
      `UPDATE pelanggan
       SET is_active = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, user_id, nama_lengkap, no_telepon, email, alamat, is_active, updated_at`,
      [is_active, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pelanggan tidak ditemukan',
        code: 'PELANGGAN_NOT_FOUND',
      });
    }

    return res.json({
      success: true,
      message: is_active ? 'Pelanggan berhasil diaktifkan' : 'Pelanggan berhasil dinonaktifkan; kendaraan dan riwayat servis tetap tersimpan',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Set pelanggan status error:', error);
    return res.status(500).json({
      success: false,
      message: 'Status pelanggan gagal diperbarui',
      code: 'SERVER_ERROR',
    });
  }
};

const deletePelanggan = async (req, res) => {
  try {
    const { id } = req.params;

    const servisCheck = await query(
      `SELECT COUNT(*) FROM servis s
       JOIN kendaraan k ON s.kendaraan_id = k.id
       WHERE k.pelanggan_id = $1 AND s.status IN ('menunggu', 'proses')`,
      [id]
    );

    if (parseInt(servisCheck.rows[0].count) > 0) {
      return res.status(409).json({
        success: false,
        message: 'Pelanggan masih memiliki pesanan servis aktif (menunggu/dikerjakan) dan tidak dapat dihapus.',
        code: 'PELANGGAN_HAS_ACTIVE_SERVIS',
      });
    }

    const kendaraanCheck = await query('SELECT COUNT(*) FROM kendaraan WHERE pelanggan_id = $1', [id]);
    if (parseInt(kendaraanCheck.rows[0].count) > 0) {
      return res.status(409).json({
        success: false,
        message: 'Pelanggan masih memiliki data kendaraan. Hapus atau pindahkan kendaraan terlebih dahulu sebelum menghapus pelanggan.',
        code: 'PELANGGAN_HAS_KENDARAAN',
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
  getMyProfile,
  getAllPelanggan,
  getPelangganById,
  createPelanggan,
  updatePelanggan,
  setPelangganStatus,
  deletePelanggan,
};
