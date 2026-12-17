const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { query, getClient } = require('../config/db');

const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { userId: user.id, username: user.username, role: user.role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' }
  );

  const refreshToken = jwt.sign(
    { userId: user.id, type: 'refresh' },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d' }
  );

  return { accessToken, refreshToken };
};

const register = async (req, res) => {
  let client;
  try {
    const { nama, email, password, no_hp, alamat } = req.body;
    client = await getClient();
    await client.query('BEGIN');

    const existingUser = await client.query(
      'SELECT id FROM users WHERE LOWER(email) = LOWER($1) UNION ALL SELECT id FROM pelanggan WHERE LOWER(email) = LOWER($1) LIMIT 1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        success: false,
        message: 'Email sudah terdaftar',
        code: 'USER_EXISTS',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const username = `pelanggan_${uuidv4().replace(/-/g, '').slice(0, 20)}`;
    const userResult = await client.query(
      `INSERT INTO users (username, email, password_hash, role, nama_lengkap, no_telepon)
       VALUES ($1, $2, $3, 'pelanggan', $4, $5)
       RETURNING id`,
      [username, email.trim().toLowerCase(), passwordHash, nama.trim(), no_hp.trim()]
    );

    const userId = userResult.rows[0].id;
    await client.query(
      `INSERT INTO pelanggan (user_id, nama_lengkap, no_telepon, email, alamat)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, nama.trim(), no_hp.trim(), email.trim().toLowerCase(), alamat.trim()]
    );
    await client.query('COMMIT');

    return res.status(201).json({
      success: true,
      message: 'Registrasi berhasil',
      data: { user_id: userId },
    });
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error('Register error:', error);
    if (error.code === '23505') {
      return res.status(409).json({ success: false, message: 'Email sudah terdaftar', code: 'USER_EXISTS' });
    }
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  } finally {
    if (client) client.release();
  }
};
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await query(
      'SELECT id, username, email, password_hash, role, nama_lengkap, no_telepon, is_active FROM users WHERE LOWER(email) = LOWER($1) OR username = $1 LIMIT 1',
      [email.trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah',
        code: 'INVALID_CREDENTIALS',
      });
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Akun telah dinonaktifkan',
        code: 'ACCOUNT_DISABLED',
      });
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah',
        code: 'INVALID_CREDENTIALS',
      });
    }

    const tokens = generateTokens(user);
    return res.json({
      success: true,
      message: 'Login berhasil',
      data: {
        access_token: tokens.accessToken,
        refresh_token: tokens.refreshToken,
        user_id: user.id,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};
const refreshToken = async (req, res) => {
  try {
    const refreshToken = req.body.refresh_token || req.body.refreshToken;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token diperlukan',
        code: 'REFRESH_TOKEN_MISSING',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token tidak valid atau kedaluwarsa',
        code: 'REFRESH_TOKEN_INVALID',
      });
    }

    if (decoded.type !== 'refresh') {
      return res.status(401).json({
        success: false,
        message: 'Token tidak valid',
        code: 'TOKEN_INVALID',
      });
    }

    const result = await query(
      'SELECT id, username, email, role, nama_lengkap, no_telepon, is_active FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0 || !result.rows[0].is_active) {
      return res.status(401).json({
        success: false,
        message: 'Pengguna tidak ditemukan atau dinonaktifkan',
        code: 'USER_NOT_FOUND',
      });
    }

    const user = result.rows[0];
    const tokens = generateTokens(user);

    res.json({
      success: true,
      message: 'Token berhasil diperbarui',
      data: {
        access_token: tokens.accessToken,
        refresh_token: tokens.refreshToken,
      },
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const logout = async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Logout berhasil',
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const getProfile = async (req, res) => {
  try {
    const result = await query(
      'SELECT id, username, email, role, nama_lengkap, no_telepon, is_active, created_at, updated_at FROM users WHERE id = $1',
      [req.user.id]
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
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const result = await query(
      'SELECT password_hash FROM users WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan',
        code: 'USER_NOT_FOUND',
      });
    }

    const isValidPassword = await bcrypt.compare(currentPassword, result.rows[0].password_hash);

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Password saat ini salah',
        code: 'INVALID_PASSWORD',
      });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    await query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [newPasswordHash, req.user.id]
    );

    res.json({
      success: true,
      message: 'Password berhasil diubah',
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

module.exports = {
  register,
  login,
  refreshToken,
  logout,
  getProfile,
  changePassword,
};