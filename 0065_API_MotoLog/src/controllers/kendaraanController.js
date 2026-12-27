const { query } = require('../config/db');

const getMyKendaraan = async (req, res) => {
  try {
    const result = await query(
      `SELECT k.id, k.pelanggan_id, k.merk, k.model, k.tahun, k.nomor_polisi,
              k.warna, k.km_terakhir, k.foto, k.created_at,
              (SELECT MAX(s.tanggal_masuk)::date::text FROM servis s
               WHERE s.kendaraan_id = k.id AND s.status = 'selesai') AS tanggal_servis_terakhir
       FROM kendaraan k
       JOIN pelanggan p ON p.id = k.pelanggan_id
       WHERE p.user_id = $1 AND p.is_active = true
       ORDER BY k.created_at DESC`,
      [req.user.id]
    );

    return res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get own vehicles error:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const getAllKendaraan = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', pelanggan_id } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (req.user.role === 'mekanik') {
    }

    if (search) {
      whereClause += ` AND (k.merk ILIKE $${paramIndex} OR k.model ILIKE $${paramIndex} OR k.nomor_polisi ILIKE $${paramIndex} OR p.nama_lengkap ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (pelanggan_id) {
      whereClause += ` AND k.pelanggan_id = $${paramIndex}`;
      params.push(pelanggan_id);
      paramIndex++;
    }

    params.push(limit, offset);

    const countResult = await query(
      `SELECT COUNT(*) FROM kendaraan k
       JOIN pelanggan p ON k.pelanggan_id = p.id
       ${whereClause}`,
      params.slice(0, -2)
    );

    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT k.id, k.merk, k.model, k.tahun, k.nomor_polisi, k.nomor_rangka, k.nomor_mesin, k.warna, k.cc,
              k.km_terakhir, k.foto, k.is_active,
              k.created_at, k.updated_at,
              p.id as pelanggan_id, p.user_id as pelanggan_user_id,
              p.nama_lengkap as pelanggan_nama, p.no_telepon as pelanggan_telepon
       FROM kendaraan k
       JOIN pelanggan p ON k.pelanggan_id = p.id
       ${whereClause}
       ORDER BY k.created_at DESC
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
    console.error('Get all kendaraan error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const getKendaraanById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT k.id, k.merk, k.model, k.tahun, k.nomor_polisi, k.nomor_rangka, k.nomor_mesin, k.warna, k.cc,
              k.created_at, k.updated_at,
              p.id as pelanggan_id, p.nama_lengkap as pelanggan_nama, p.no_telepon as pelanggan_telepon, p.email as pelanggan_email, p.alamat as pelanggan_alamat
       FROM kendaraan k
       JOIN pelanggan p ON k.pelanggan_id = p.id
       WHERE k.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kendaraan tidak ditemukan',
        code: 'KENDARAAN_NOT_FOUND',
      });
    }

    const servisResult = await query(
      `SELECT id, nomor_servis, status, keluhan, total_biaya, tanggal_masuk, tanggal_selesai
       FROM servis
       WHERE kendaraan_id = $1
       ORDER BY tanggal_masuk DESC
       LIMIT 10`,
      [id]
    );

    res.json({
      success: true,
      data: {
        ...result.rows[0],
        riwayat_servis: servisResult.rows,
      },
    });
  } catch (error) {
    console.error('Get kendaraan by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const createKendaraan = async (req, res) => {
  try {
    const { pelanggan_id, merk, model, tahun, nomor_polisi, nomor_rangka, nomor_mesin, warna, cc, km_terakhir = 0, foto = null } = req.body;

    const pelangganCheck = await query(
      'SELECT id FROM pelanggan WHERE id = $1 AND is_active = true',
      [pelanggan_id]
    );

    if (pelangganCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pelanggan tidak ditemukan atau sedang dinonaktifkan',
        code: 'PELANGGAN_NOT_FOUND',
      });
    }

    const existingPolisi = await query(
      'SELECT id FROM kendaraan WHERE nomor_polisi = $1',
      [nomor_polisi]
    );

    if (existingPolisi.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Nomor polisi sudah terdaftar',
        code: 'POLISI_EXISTS',
      });
    }

    if (nomor_rangka) {
      const existingRangka = await query(
        'SELECT id FROM kendaraan WHERE nomor_rangka = $1',
        [nomor_rangka]
      );
      if (existingRangka.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Nomor rangka sudah terdaftar',
          code: 'RANGKA_EXISTS',
        });
      }
    }

    const result = await query(
      `INSERT INTO kendaraan (pelanggan_id, merk, model, tahun, nomor_polisi, nomor_rangka, nomor_mesin, warna, cc, km_terakhir, foto)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id, pelanggan_id, merk, model, tahun, nomor_polisi, nomor_rangka, nomor_mesin, warna, cc, km_terakhir, foto, is_active, created_at`,
      [pelanggan_id, merk, model, tahun, nomor_polisi, nomor_rangka, nomor_mesin, warna, cc, km_terakhir, foto]
    );

    res.status(201).json({
      success: true,
      message: 'Kendaraan berhasil ditambahkan',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Create kendaraan error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const updateKendaraan = async (req, res) => {
  try {
    const { id } = req.params;
    const { merk, model, tahun, nomor_polisi, nomor_rangka, nomor_mesin, warna, cc, km_terakhir, foto } = req.body;

    const existingPolisi = await query(
      'SELECT id FROM kendaraan WHERE nomor_polisi = $1 AND id != $2',
      [nomor_polisi, id]
    );

    if (existingPolisi.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Nomor polisi sudah digunakan',
        code: 'POLISI_EXISTS',
      });
    }

    if (nomor_rangka) {
      const existingRangka = await query(
        'SELECT id FROM kendaraan WHERE nomor_rangka = $1 AND id != $2',
        [nomor_rangka, id]
      );
      if (existingRangka.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Nomor rangka sudah digunakan',
          code: 'RANGKA_EXISTS',
        });
      }
    }

    const result = await query(
      `UPDATE kendaraan 
       SET merk = $1, model = $2, tahun = $3, nomor_polisi = $4, nomor_rangka = COALESCE($5, nomor_rangka), nomor_mesin = COALESCE($6, nomor_mesin), warna = $7, cc = COALESCE($8, cc),
           km_terakhir = COALESCE($9, km_terakhir), foto = COALESCE($10, foto), updated_at = CURRENT_TIMESTAMP
       WHERE id = $11
       RETURNING id, pelanggan_id, merk, model, tahun, nomor_polisi, nomor_rangka, nomor_mesin, warna, cc, km_terakhir, foto, is_active, updated_at`,
      [merk, model, tahun, nomor_polisi, nomor_rangka, nomor_mesin, warna, cc, km_terakhir, foto, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kendaraan tidak ditemukan',
        code: 'KENDARAAN_NOT_FOUND',
      });
    }

    res.json({
      success: true,
      message: 'Kendaraan berhasil diperbarui',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Update kendaraan error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const deleteKendaraan = async (req, res) => {
  try {
    const { id } = req.params;

    const servisCheck = await query(
      'SELECT COUNT(*) FROM servis WHERE kendaraan_id = $1',
      [id]
    );

    if (parseInt(servisCheck.rows[0].count) > 0) {
      return res.status(409).json({
        success: false,
        message: 'Tidak dapat menghapus kendaraan yang memiliki riwayat servis',
        code: 'KENDARAAN_HAS_SERVIS',
      });
    }

    const result = await query(
      'DELETE FROM kendaraan WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kendaraan tidak ditemukan',
        code: 'KENDARAAN_NOT_FOUND',
      });
    }

    res.json({
      success: true,
      message: 'Kendaraan berhasil dihapus',
    });
  } catch (error) {
    console.error('Delete kendaraan error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const getKendaraanByPelanggan = async (req, res) => {
  try {
    const { pelangganId } = req.params;

    const result = await query(
      `SELECT id, pelanggan_id, merk, model, tahun, nomor_polisi, warna, cc, km_terakhir, foto, is_active, created_at
       FROM kendaraan
       WHERE pelanggan_id = $1
       ORDER BY created_at DESC`,
      [pelangganId]
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Get kendaraan by pelanggan error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

module.exports = {
  getMyKendaraan,
  getAllKendaraan,
  getKendaraanById,
  createKendaraan,
  updateKendaraan,
  deleteKendaraan,
  getKendaraanByPelanggan,
};
