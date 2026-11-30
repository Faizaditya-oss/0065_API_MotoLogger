const bcrypt = require('bcryptjs');
const { query } = require('../config/db');

const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', role = '', is_active } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (search) {
      whereClause += ` AND (username ILIKE $${paramIndex} OR email ILIKE $${paramIndex} OR nama_lengkap ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (role) {
      whereClause += ` AND role = $${paramIndex}`;
      params.push(role);
      paramIndex++;
    }

    if (is_active !== undefined) {
      whereClause += ` AND is_active = $${paramIndex}`;
      params.push(is_active === 'true');
      paramIndex++;
    }

    params.push(limit, offset);

    const countResult = await query(
      `SELECT COUNT(*) FROM users ${whereClause}`,
      params.slice(0, -2)
    );

    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT id, username, email, role, nama_lengkap, no_telepon, is_active, created_at, updated_at
       FROM users ${whereClause}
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
    console.error('Get all users error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      'SELECT id, username, email, role, nama_lengkap, no_telepon, is_active, created_at, updated_at FROM users WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan',
        code: 'USER_NOT_FOUND',
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Get user by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const createUser = async (req, res) => {
  try {
    const { username, email, password, role, nama_lengkap, no_telepon } = req.body;

    const existingUser = await query(
      'SELECT id FROM users WHERE username = $1 OR email = $2',
      [username, email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Username atau email sudah terdaftar',
        code: 'USER_EXISTS',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await query(
      `INSERT INTO users (username, email, password_hash, role, nama_lengkap, no_telepon)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, username, email, role, nama_lengkap, no_telepon, is_active, created_at`,
      [username, email, passwordHash, role || 'mekanik', nama_lengkap, no_telepon]
    );

    res.status(201).json({
      success: true,
      message: 'Pengguna berhasil dibuat',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { username, email, role, nama_lengkap, no_telepon, is_active } = req.body;

    if (id === req.user.id && is_active === false) {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat menonaktifkan akun sendiri',
        code: 'CANNOT_DISABLE_SELF',
      });
    }

    if (id === req.user.id && role && role !== req.user.role) {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat mengubah role sendiri',
        code: 'CANNOT_CHANGE_OWN_ROLE',
      });
    }

    const existingUser = await query(
      'SELECT id FROM users WHERE (username = $1 OR email = $2) AND id != $3',
      [username, email, id]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Username atau email sudah digunakan',
        code: 'USER_EXISTS',
      });
    }

    const result = await query(
      `UPDATE users 
       SET username = $1, email = $2, role = $3, nama_lengkap = $4, no_telepon = $5, is_active = $6
       WHERE id = $7
       RETURNING id, username, email, role, nama_lengkap, no_telepon, is_active, updated_at`,
      [username, email, role, nama_lengkap, no_telepon, is_active, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan',
        code: 'USER_NOT_FOUND',
      });
    }

    res.json({
      success: true,
      message: 'Pengguna berhasil diperbarui',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat menghapus akun sendiri',
        code: 'CANNOT_DELETE_SELF',
      });
    }

    const result = await query(
      'DELETE FROM users WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan',
        code: 'USER_NOT_FOUND',
      });
    }

    res.json({
      success: true,
      message: 'Pengguna berhasil dihapus',
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const getMekanikList = async (req, res) => {
  try {
    const result = await query(
      `SELECT id, username, nama_lengkap, no_telepon 
       FROM users 
       WHERE role = 'mekanik' AND is_active = true
       ORDER BY nama_lengkap ASC`
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Get mekanik list error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  getMekanikList,
};