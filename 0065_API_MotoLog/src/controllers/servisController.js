const { query, getClient } = require('../config/db');

const generateNomorServis = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `SRV-${year}${month}${day}${random}`;
};

const getMyServis = async (req, res) => {
  try {
    const rawLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isInteger(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 50;
    const result = await query(
      `SELECT s.id, s.nomor_servis, s.status, s.keluhan, s.total_biaya, s.biaya_jasa,
              s.tanggal_masuk, s.tanggal_selesai, s.tanggal_diambil,
              k.id AS kendaraan_id, k.nomor_polisi, k.merk, k.model,
              COALESCE((
                SELECT json_agg(json_build_object(
                  'id', ds.id, 'servis_id', ds.servis_id, 'sparepart_id', ds.sparepart_id,
                  'jumlah', ds.jumlah, 'harga_satuan', ds.harga_satuan, 'subtotal', ds.subtotal,
                  'kode_sparepart', sp.kode_sparepart, 'nama_sparepart', sp.nama_sparepart
                ) ORDER BY ds.created_at)
                FROM detail_servis ds JOIN sparepart sp ON sp.id = ds.sparepart_id
                WHERE ds.servis_id = s.id
              ), '[]'::json) AS detail_servis
       FROM servis s
       JOIN kendaraan k ON k.id = s.kendaraan_id
       JOIN pelanggan p ON p.id = k.pelanggan_id
       WHERE p.user_id = $1 AND p.is_active = true
       ORDER BY s.tanggal_masuk DESC
       LIMIT $2`,
      [req.user.id, limit]
    );

    return res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get own service history error:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const getAllServis = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = '', mekanik_id, start_date, end_date } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (req.user.role === 'mekanik') {
      whereClause += ` AND s.mekanik_id = $${paramIndex}`;
      params.push(req.user.id);
      paramIndex++;
    }

    if (search) {
      whereClause += ` AND (s.nomor_servis ILIKE $${paramIndex} OR k.nomor_polisi ILIKE $${paramIndex} OR p.nama_lengkap ILIKE $${paramIndex} OR s.keluhan ILIKE $${paramIndex} OR s.status ILIKE $${paramIndex})`;
      const normalizedSearch = ({
        'belum diperbaiki': 'menunggu',
        'dikerjakan': 'proses',
        'dibatalkan': 'batal',
      })[search.trim().toLowerCase()] || search;
      params.push(`%${normalizedSearch}%`);
      paramIndex++;
    }

    if (status) {
      whereClause += ` AND s.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (mekanik_id && req.user.role === 'admin') {
      whereClause += ` AND s.mekanik_id = $${paramIndex}`;
      params.push(mekanik_id);
      paramIndex++;
    }

    if (start_date) {
      whereClause += ` AND s.tanggal_masuk >= $${paramIndex}`;
      params.push(start_date);
      paramIndex++;
    }

    if (end_date) {
      whereClause += ` AND s.tanggal_masuk <= $${paramIndex}`;
      params.push(end_date + ' 23:59:59');
      paramIndex++;
    }

    params.push(limit, offset);

    const countResult = await query(
      `SELECT COUNT(*) FROM servis s
       JOIN kendaraan k ON s.kendaraan_id = k.id
       JOIN pelanggan p ON k.pelanggan_id = p.id
       ${whereClause}`,
      params.slice(0, -2)
    );

    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT s.id, s.nomor_servis, s.status, s.keluhan, s.diagnosa, s.total_biaya, s.km_saat_servis, s.biaya_jasa,
              s.tanggal_masuk, s.tanggal_selesai, s.tanggal_diambil, s.catatan,
              s.created_at, s.updated_at,
              k.id as kendaraan_id, k.merk, k.model, k.nomor_polisi, k.tahun,
              p.id as pelanggan_id, p.nama_lengkap as pelanggan_nama, p.no_telepon as pelanggan_telepon,
              u.id as mekanik_id, u.nama_lengkap as mekanik_nama
       FROM servis s
       JOIN kendaraan k ON s.kendaraan_id = k.id
       JOIN pelanggan p ON k.pelanggan_id = p.id
       LEFT JOIN users u ON s.mekanik_id = u.id
       ${whereClause}
       ORDER BY s.tanggal_masuk DESC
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
    console.error('Get all servis error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

// Mekanik hanya menerima antrean aktif yang secara eksplisit ditugaskan kepadanya.
const getMyAssignedServis = async (req, res) => {
  try {
    const rawLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isInteger(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 50;
    const result = await query(
      `SELECT s.id, s.nomor_servis, s.status, s.keluhan, s.tanggal_masuk,
              k.merk, k.model, k.nomor_polisi,
              p.nama_lengkap AS pelanggan_nama, p.no_telepon AS pelanggan_telepon
       FROM servis s
       JOIN kendaraan k ON k.id = s.kendaraan_id
       JOIN pelanggan p ON p.id = k.pelanggan_id
       WHERE s.mekanik_id = $1 AND s.status IN ('menunggu', 'proses')
       ORDER BY CASE s.status WHEN 'menunggu' THEN 0 ELSE 1 END, s.tanggal_masuk ASC
       LIMIT $2`,
      [req.user.id, limit]
    );

    return res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get assigned mechanic queue error:', error);
    return res.status(500).json({
      success: false,
      message: 'Antrean pesanan mekanik gagal dimuat',
      code: 'SERVER_ERROR',
    });
  }
};

const getServisById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT s.id, s.nomor_servis, s.status, s.keluhan, s.diagnosa, s.total_biaya,
              s.tanggal_masuk, s.tanggal_selesai, s.tanggal_diambil, s.catatan,
              s.km_saat_servis, s.biaya_jasa,
              s.created_at, s.updated_at,
              k.id as kendaraan_id, k.merk, k.model, k.nomor_polisi, k.tahun, k.warna, k.cc,
              p.id as pelanggan_id, p.nama_lengkap as pelanggan_nama, p.no_telepon as pelanggan_telepon, p.email as pelanggan_email, p.alamat as pelanggan_alamat,
              u.id as mekanik_id, u.nama_lengkap as mekanik_nama
       FROM servis s
       JOIN kendaraan k ON s.kendaraan_id = k.id
       JOIN pelanggan p ON k.pelanggan_id = p.id
       LEFT JOIN users u ON s.mekanik_id = u.id
       WHERE s.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Servis tidak ditemukan',
        code: 'SERVIS_NOT_FOUND',
      });
    }

    if (req.user.role === 'mekanik' && result.rows[0].mekanik_id !== req.user.id) {
      return res.status(404).json({
        success: false,
        message: 'Servis tidak ditemukan',
        code: 'SERVIS_NOT_FOUND',
      });
    }

    const detailResult = await query(
      `SELECT ds.id, ds.jumlah, ds.harga_satuan, ds.subtotal,
              sp.id as sparepart_id, sp.kode_sparepart, sp.nama_sparepart, sp.satuan
       FROM detail_servis ds
       JOIN sparepart sp ON ds.sparepart_id = sp.id
       WHERE ds.servis_id = $1
       ORDER BY ds.created_at`,
      [id]
    );

    res.json({
      success: true,
      data: {
        ...result.rows[0],
        detail_servis: detailResult.rows,
      },
    });
  } catch (error) {
    console.error('Get servis by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const createServis = async (req, res) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const { kendaraan_id, mekanik_id, keluhan, diagnosa, catatan, detail_servis,
      tanggal_masuk, km_saat_servis = 0, biaya_jasa = 0 } = req.body;

    const kendaraanCheck = await client.query(
      `SELECT k.id FROM kendaraan k
       JOIN pelanggan p ON p.id = k.pelanggan_id
       WHERE k.id = $1 AND p.is_active = true`,
      [kendaraan_id]
    );

    if (kendaraanCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Kendaraan tidak ditemukan atau pelanggan pemiliknya sedang dinonaktifkan',
        code: 'KENDARAAN_NOT_FOUND',
      });
    }

    if (mekanik_id) {
      const mekanikCheck = await client.query(
        "SELECT id FROM users WHERE id = $1 AND role = 'mekanik' AND is_active = true",
        [mekanik_id]
      );
      if (mekanikCheck.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({
          success: false,
          message: 'Mekanik tidak ditemukan atau tidak aktif',
          code: 'MEKANIK_NOT_FOUND',
        });
      }
    }

    let finalMekanikId = mekanik_id;
    if (req.user.role === 'mekanik') {
      if (mekanik_id && mekanik_id !== req.user.id) {
        await client.query('ROLLBACK');
        return res.status(403).json({
          success: false,
          message: 'Mekanik tidak dapat membuat pesanan untuk mekanik lain',
          code: 'FORBIDDEN',
        });
      }
      finalMekanikId = req.user.id;
    }

    const nomorServis = generateNomorServis();

    const servisResult = await client.query(
      `INSERT INTO servis (nomor_servis, kendaraan_id, mekanik_id, keluhan, diagnosa, catatan, status, tanggal_masuk, km_saat_servis, biaya_jasa)
       VALUES ($1, $2, $3, $4, $5, $6, 'menunggu', COALESCE($7::timestamptz, CURRENT_TIMESTAMP), $8, $9)
       RETURNING id, nomor_servis, kendaraan_id, mekanik_id, keluhan, diagnosa, catatan, status,
                 total_biaya, tanggal_masuk, km_saat_servis, biaya_jasa`,
      [nomorServis, kendaraan_id, finalMekanikId, keluhan, diagnosa, catatan, tanggal_masuk || null, km_saat_servis, biaya_jasa]
    );

    const servis = servisResult.rows[0];

    if (detail_servis && detail_servis.length > 0) {
      for (const item of detail_servis) {
        const { sparepart_id, jumlah } = item;

        const sparepartResult = await client.query(
          'SELECT id, nama_sparepart, harga_jual, stok, is_active FROM sparepart WHERE id = $1',
          [sparepart_id]
        );

        if (sparepartResult.rows.length === 0) {
          await client.query('ROLLBACK');
          return res.status(404).json({
            success: false,
            message: `Sparepart dengan ID ${sparepart_id} tidak ditemukan`,
            code: 'SPAREPART_NOT_FOUND',
          });
        }

        const sparepart = sparepartResult.rows[0];

        if (!sparepart.is_active) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            success: false,
            message: `Sparepart ${sparepart.nama_sparepart} tidak aktif`,
            code: 'SPAREPART_INACTIVE',
          });
        }

        if (parseInt(sparepart.stok) < parseInt(jumlah)) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            success: false,
            message: `Stok ${sparepart.nama_sparepart} tidak mencukupi (tersedia: ${sparepart.stok}, diminta: ${jumlah})`,
            code: 'INSUFFICIENT_STOCK',
          });
        }

        const hargaSatuan = item.harga_satuan ?? sparepart.harga_jual;

        await client.query(
          `INSERT INTO detail_servis (servis_id, sparepart_id, jumlah, harga_satuan)
           VALUES ($1, $2, $3, $4)`,
          [servis.id, sparepart_id, jumlah, hargaSatuan]
        );

        await client.query(
          'UPDATE sparepart SET stok = stok - $1 WHERE id = $2',
          [jumlah, sparepart_id]
        );
      }
    }

    await client.query(
      `UPDATE servis s
       SET total_biaya = s.biaya_jasa + COALESCE(
         (SELECT SUM(ds.jumlah * ds.harga_satuan) FROM detail_servis ds WHERE ds.servis_id = s.id), 0
       )
       WHERE s.id = $1`,
      [servis.id]
    );

    await client.query('COMMIT');

    const finalResult = await query(
      `SELECT s.id, s.nomor_servis, s.status, s.keluhan, s.diagnosa, s.total_biaya,
              s.tanggal_masuk, s.catatan, s.km_saat_servis, s.biaya_jasa,
              k.id as kendaraan_id, k.merk, k.model, k.nomor_polisi,
              p.id as pelanggan_id, p.nama_lengkap as pelanggan_nama, p.no_telepon as pelanggan_telepon,
              u.id as mekanik_id, u.nama_lengkap as mekanik_nama
       FROM servis s
       JOIN kendaraan k ON s.kendaraan_id = k.id
       JOIN pelanggan p ON k.pelanggan_id = p.id
       LEFT JOIN users u ON s.mekanik_id = u.id
       WHERE s.id = $1`,
      [servis.id]
    );

    const detailFinalResult = await query(
      `SELECT ds.id, ds.jumlah, ds.harga_satuan, ds.subtotal,
              sp.id as sparepart_id, sp.kode_sparepart, sp.nama_sparepart, sp.satuan
       FROM detail_servis ds
       JOIN sparepart sp ON ds.sparepart_id = sp.id
       WHERE ds.servis_id = $1`,
      [servis.id]
    );

    res.status(201).json({
      success: true,
      message: 'Servis berhasil dibuat',
      data: {
        ...finalResult.rows[0],
        detail_servis: detailFinalResult.rows,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Create servis error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  } finally {
    client.release();
  }
};

const updateServis = async (req, res) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const { id } = req.params;
    const { status, diagnosa, catatan, mekanik_id, detail_servis,
      keluhan, tanggal_masuk, km_saat_servis, biaya_jasa } = req.body;

    const servisCheck = await client.query(
      'SELECT id, status, total_biaya, biaya_jasa, mekanik_id FROM servis WHERE id = $1',
      [id]
    );

    if (servisCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Servis tidak ditemukan',
        code: 'SERVIS_NOT_FOUND',
      });
    }

    const currentServis = servisCheck.rows[0];

    if (req.user.role === 'mekanik') {
      const includesAdminFields = ['keluhan', 'tanggal_masuk', 'km_saat_servis', 'biaya_jasa', 'mekanik_id', 'diagnosa', 'catatan']
        .some((field) => Object.prototype.hasOwnProperty.call(req.body, field));
      if (includesAdminFields) {
        await client.query('ROLLBACK');
        return res.status(403).json({
          success: false,
          message: 'Mekanik hanya dapat mengubah status dan detail sparepart',
          code: 'FORBIDDEN',
        });
      }
    }

    if (req.user.role === 'mekanik' && currentServis.mekanik_id !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki akses untuk mengubah servis ini',
        code: 'FORBIDDEN',
      });
    }

    if (req.user.role === 'mekanik' && Array.isArray(detail_servis) && currentServis.status !== 'proses') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'Sparepart hanya dapat dicatat pada servis yang sedang dikerjakan',
        code: 'INVALID_STATUS_FOR_PARTS',
      });
    }

    let finalMekanikId = mekanik_id;
    if (mekanik_id) {
      const mekanikCheck = await client.query(
        "SELECT id FROM users WHERE id = $1 AND role = 'mekanik' AND is_active = true",
        [mekanik_id]
      );
      if (mekanikCheck.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({
          success: false,
          message: 'Mekanik tidak ditemukan atau tidak aktif',
          code: 'MEKANIK_NOT_FOUND',
        });
      }
    }

    if (req.user.role === 'mekanik' && mekanik_id && mekanik_id !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({
        success: false,
        message: 'Mekanik tidak dapat memindahkan servis ke mekanik lain',
        code: 'FORBIDDEN',
      });
    }

    const updates = [];
    const values = [];
    let paramIndex = 1;

    if (status) {
      updates.push(`status = $${paramIndex}`);
      values.push(status);
      paramIndex++;

      if (status === 'selesai' && currentServis.status !== 'selesai') {
        updates.push(`tanggal_selesai = CURRENT_TIMESTAMP`);
      } else if (status !== 'selesai' && status !== 'diambil') {
        updates.push(`tanggal_selesai = NULL`);
      }

      if (status === 'diambil' && currentServis.status !== 'diambil') {
        updates.push(`tanggal_diambil = CURRENT_TIMESTAMP`);
      } else if (status !== 'diambil') {
        updates.push(`tanggal_diambil = NULL`);
      }
    }

    if (keluhan !== undefined) {
      updates.push(`keluhan = $${paramIndex}`);
      values.push(keluhan);
      paramIndex++;
    }

    if (tanggal_masuk !== undefined) {
      updates.push(`tanggal_masuk = $${paramIndex}`);
      values.push(tanggal_masuk);
      paramIndex++;
    }

    if (km_saat_servis !== undefined) {
      updates.push(`km_saat_servis = $${paramIndex}`);
      values.push(km_saat_servis);
      paramIndex++;
    }

    if (biaya_jasa !== undefined) {
      updates.push(`biaya_jasa = $${paramIndex}`);
      values.push(biaya_jasa);
      paramIndex++;
    }

    if (diagnosa !== undefined) {
      updates.push(`diagnosa = $${paramIndex}`);
      values.push(diagnosa);
      paramIndex++;
    }

    if (catatan !== undefined) {
      updates.push(`catatan = $${paramIndex}`);
      values.push(catatan);
      paramIndex++;
    }

    if (finalMekanikId !== undefined) {
      updates.push(`mekanik_id = $${paramIndex}`);
      values.push(finalMekanikId);
      paramIndex++;
    }

    if (updates.length > 0) {
      values.push(id);
      await client.query(
        `UPDATE servis SET ${updates.join(', ')} WHERE id = $${paramIndex}`,
        values
      );
    }

    if (Array.isArray(detail_servis)) {
      const existingDetails = await client.query(
        'SELECT ds.id, ds.sparepart_id, ds.jumlah, ds.harga_satuan, sp.stok FROM detail_servis ds JOIN sparepart sp ON ds.sparepart_id = sp.id WHERE ds.servis_id = $1',
        [id]
      );
      const originalPrices = new Map(existingDetails.rows.map((item) => [item.sparepart_id, item.harga_satuan]));

      for (const existing of existingDetails.rows) {
        await client.query(
          'UPDATE sparepart SET stok = stok + $1 WHERE id = $2',
          [existing.jumlah, existing.sparepart_id]
        );
      }

      await client.query('DELETE FROM detail_servis WHERE servis_id = $1', [id]);

      for (const item of detail_servis) {
        const { sparepart_id, jumlah } = item;

        const sparepartResult = await client.query(
          'SELECT id, nama_sparepart, harga_jual, stok, is_active FROM sparepart WHERE id = $1',
          [sparepart_id]
        );

        if (sparepartResult.rows.length === 0) {
          await client.query('ROLLBACK');
          return res.status(404).json({
            success: false,
            message: `Sparepart dengan ID ${sparepart_id} tidak ditemukan`,
            code: 'SPAREPART_NOT_FOUND',
          });
        }

        const sparepart = sparepartResult.rows[0];

        if (!sparepart.is_active) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            success: false,
            message: `Sparepart ${sparepart.nama_sparepart} tidak aktif`,
            code: 'SPAREPART_INACTIVE',
          });
        }

        if (parseInt(sparepart.stok) < parseInt(jumlah)) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            success: false,
            message: `Stok ${sparepart.nama_sparepart} tidak mencukupi (tersedia: ${sparepart.stok}, diminta: ${jumlah})`,
            code: 'INSUFFICIENT_STOCK',
          });
        }

        // Pertahankan harga transaksi lama untuk sparepart yang sudah tercatat;
        // item baru memakai harga jual inventaris saat ini.
        const hargaSatuan = item.harga_satuan ?? originalPrices.get(sparepart_id) ?? sparepart.harga_jual;

        await client.query(
          `INSERT INTO detail_servis (servis_id, sparepart_id, jumlah, harga_satuan)
           VALUES ($1, $2, $3, $4)`,
          [id, sparepart_id, jumlah, hargaSatuan]
        );

        await client.query(
          'UPDATE sparepart SET stok = stok - $1 WHERE id = $2',
          [jumlah, sparepart_id]
        );
      }

      await client.query(
        `UPDATE servis s
         SET total_biaya = s.biaya_jasa + COALESCE(
           (SELECT SUM(ds.jumlah * ds.harga_satuan) FROM detail_servis ds WHERE ds.servis_id = s.id), 0
         )
         WHERE s.id = $1`,
        [id]
      );
    } else if (biaya_jasa !== undefined) {
      await client.query(
        `UPDATE servis
         SET total_biaya = $1 + COALESCE((SELECT SUM(jumlah * harga_satuan) FROM detail_servis WHERE servis_id = $2), 0)
         WHERE id = $2`,
        [biaya_jasa, id]
      );
    }

    await client.query('COMMIT');

    const finalResult = await query(
      `SELECT s.id, s.nomor_servis, s.status, s.keluhan, s.diagnosa, s.total_biaya,
              s.tanggal_masuk, s.tanggal_selesai, s.tanggal_diambil, s.catatan,
              s.km_saat_servis, s.biaya_jasa,
              k.id as kendaraan_id, k.merk, k.model, k.nomor_polisi,
              p.id as pelanggan_id, p.nama_lengkap as pelanggan_nama, p.no_telepon as pelanggan_telepon,
              u.id as mekanik_id, u.nama_lengkap as mekanik_nama
       FROM servis s
       JOIN kendaraan k ON s.kendaraan_id = k.id
       JOIN pelanggan p ON k.pelanggan_id = p.id
       LEFT JOIN users u ON s.mekanik_id = u.id
       WHERE s.id = $1`,
      [id]
    );

    const detailFinalResult = await query(
      `SELECT ds.id, ds.jumlah, ds.harga_satuan, ds.subtotal,
              sp.id as sparepart_id, sp.kode_sparepart, sp.nama_sparepart, sp.satuan
       FROM detail_servis ds
       JOIN sparepart sp ON ds.sparepart_id = sp.id
       WHERE ds.servis_id = $1`,
      [id]
    );

    res.json({
      success: true,
      message: 'Servis berhasil diperbarui',
      data: {
        ...finalResult.rows[0],
        detail_servis: detailFinalResult.rows,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Update servis error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  } finally {
    client.release();
  }
};

const deleteServis = async (req, res) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const { id } = req.params;

    const servisCheck = await client.query(
      'SELECT id, status, mekanik_id FROM servis WHERE id = $1',
      [id]
    );

    if (servisCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Servis tidak ditemukan',
        code: 'SERVIS_NOT_FOUND',
      });
    }

    const currentServis = servisCheck.rows[0];

    if (req.user.role === 'mekanik' && currentServis.mekanik_id !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki akses untuk menghapus servis ini',
        code: 'FORBIDDEN',
      });
    }

    if (currentServis.status !== 'menunggu' && currentServis.status !== 'batal') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'Hanya servis dengan status menunggu atau batal yang dapat dihapus',
        code: 'INVALID_STATUS_FOR_DELETE',
      });
    }

    const detailResult = await client.query(
      'SELECT sparepart_id, jumlah FROM detail_servis WHERE servis_id = $1',
      [id]
    );

    for (const detail of detailResult.rows) {
      await client.query(
        'UPDATE sparepart SET stok = stok + $1 WHERE id = $2',
        [detail.jumlah, detail.sparepart_id]
      );
    }

    await client.query('DELETE FROM detail_servis WHERE servis_id = $1', [id]);
    await client.query('DELETE FROM servis WHERE id = $1', [id]);

    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Servis berhasil dihapus dan stok sparepart dikembalikan',
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Delete servis error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  } finally {
    client.release();
  }
};

const updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['menunggu', 'proses', 'selesai', 'diambil', 'batal'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status tidak valid',
        code: 'INVALID_STATUS',
      });
    }

    const servisCheck = await query(
      'SELECT id, status, mekanik_id FROM servis WHERE id = $1',
      [id]
    );

    if (servisCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Servis tidak ditemukan',
        code: 'SERVIS_NOT_FOUND',
      });
    }

    const currentServis = servisCheck.rows[0];

    if (req.user.role === 'mekanik' && currentServis.mekanik_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki akses untuk mengubah status servis ini',
        code: 'FORBIDDEN',
      });
    }

    const updates = ['status = $1'];
    const values = [status];

    if (status === 'selesai' && currentServis.status !== 'selesai') {
      updates.push('tanggal_selesai = CURRENT_TIMESTAMP');
    } else if (status !== 'selesai' && status !== 'diambil') {
      updates.push('tanggal_selesai = NULL');
    }

    if (status === 'diambil' && currentServis.status !== 'diambil') {
      updates.push('tanggal_diambil = CURRENT_TIMESTAMP');
    } else if (status !== 'diambil') {
      updates.push('tanggal_diambil = NULL');
    }

    values.push(id);

    await query(
      `UPDATE servis SET ${updates.join(', ')} WHERE id = $${values.length}`,
      values
    );

    const result = await query(
      `SELECT s.id, s.nomor_servis, s.status, s.tanggal_masuk, s.tanggal_selesai, s.tanggal_diambil,
              k.nomor_polisi, p.nama_lengkap as pelanggan_nama
       FROM servis s
       JOIN kendaraan k ON s.kendaraan_id = k.id
       JOIN pelanggan p ON k.pelanggan_id = p.id
       WHERE s.id = $1`,
      [id]
    );

    res.json({
      success: true,
      message: 'Status servis berhasil diperbarui',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

const getServisStats = async (req, res) => {
  try {
    let whereClause = '';
    const params = [];

    if (req.user.role === 'mekanik') {
      whereClause = 'WHERE mekanik_id = $1';
      params.push(req.user.id);
    }

    const statsResult = await query(
      `SELECT 
         COUNT(*) as total_servis,
         COUNT(*) FILTER (WHERE status = 'menunggu') as menunggu,
         COUNT(*) FILTER (WHERE status = 'proses') as proses,
         COUNT(*) FILTER (WHERE status = 'selesai') as selesai,
         COUNT(*) FILTER (WHERE status = 'diambil') as diambil,
         COUNT(*) FILTER (WHERE status = 'batal') as batal,
         COALESCE(SUM(total_biaya) FILTER (WHERE status IN ('selesai', 'diambil')), 0) as total_pendapatan
       FROM servis ${whereClause}`,
      params
    );

    const monthlyResult = await query(
      `SELECT 
         TO_CHAR(tanggal_masuk, 'YYYY-MM') as bulan,
         COUNT(*) as jumlah_servis,
         COALESCE(SUM(total_biaya) FILTER (WHERE status IN ('selesai', 'diambil')), 0) as pendapatan
       FROM servis ${whereClause}
       GROUP BY TO_CHAR(tanggal_masuk, 'YYYY-MM')
       ORDER BY bulan DESC
       LIMIT 12`,
      params
    );

    res.json({
      success: true,
      data: {
        ringkasan: statsResult.rows[0],
        bulanan: monthlyResult.rows,
      },
    });
  } catch (error) {
    console.error('Get servis stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      code: 'SERVER_ERROR',
    });
  }
};

// Ringkasan tugas khusus untuk mekanik yang sedang login.
const getMyMechanicStats = async (req, res) => {
  try {
    const result = await query(
      `SELECT COUNT(*)::INTEGER AS total_servis,
              COUNT(*) FILTER (WHERE status = 'menunggu')::INTEGER AS menunggu,
              COUNT(*) FILTER (WHERE status = 'proses')::INTEGER AS proses,
              COUNT(*) FILTER (WHERE status = 'selesai')::INTEGER AS selesai,
              COUNT(*) FILTER (WHERE status = 'diambil')::INTEGER AS diambil,
              COUNT(*) FILTER (WHERE status = 'batal')::INTEGER AS batal,
              COALESCE(SUM(total_biaya) FILTER (WHERE status IN ('selesai', 'diambil')), 0) AS total_pendapatan
       FROM servis
       WHERE mekanik_id = $1`,
      [req.user.id]
    );

    return res.json({
      success: true,
      data: { ringkasan: result.rows[0], bulanan: [] },
    });
  } catch (error) {
    console.error('Get mechanic assigned stats error:', error);
    return res.status(500).json({
      success: false,
      message: 'Ringkasan tugas mekanik gagal dimuat',
      code: 'SERVER_ERROR',
    });
  }
};

module.exports = {
  getMyServis,
  getAllServis,
  getMyAssignedServis,
  getServisById,
  createServis,
  updateServis,
  deleteServis,
  updateStatus,
  getServisStats,
  getMyMechanicStats,
};
