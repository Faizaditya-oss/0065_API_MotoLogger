-- Schema Database untuk MotoLogger
-- 6 Tabel: users, pelanggan, kendaraan, servis, sparepart, detail_servis

-- Hapus tabel jika sudah ada (urutan terbalik karena foreign key)
DROP TABLE IF EXISTS detail_servis CASCADE;
DROP TABLE IF EXISTS servis CASCADE;
DROP TABLE IF EXISTS kendaraan CASCADE;
DROP TABLE IF EXISTS pelanggan CASCADE;
DROP TABLE IF EXISTS sparepart CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Tabel Users (Admin & Mekanik)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'mekanik', 'pelanggan')),
    nama_lengkap VARCHAR(100) NOT NULL,
    no_telepon VARCHAR(20),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabel Pelanggan
CREATE TABLE pelanggan (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    nama_lengkap VARCHAR(100) NOT NULL,
    no_telepon VARCHAR(20) NOT NULL,
    email VARCHAR(100),
    alamat TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tabel Kendaraan
CREATE TABLE kendaraan (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pelanggan_id UUID NOT NULL REFERENCES pelanggan(id) ON DELETE CASCADE,
    merk VARCHAR(50) NOT NULL,
    model VARCHAR(50) NOT NULL,
    tahun INTEGER,
    nomor_polisi VARCHAR(20) UNIQUE NOT NULL,
    nomor_rangka VARCHAR(50),
    nomor_mesin VARCHAR(50),
    warna VARCHAR(30),
    cc INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Tabel Sparepart
CREATE TABLE sparepart (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kode_sparepart VARCHAR(50) UNIQUE NOT NULL,
    nama_sparepart VARCHAR(100) NOT NULL,
    merk VARCHAR(50),
    kategori VARCHAR(50),
    harga_beli DECIMAL(12,2) NOT NULL DEFAULT 0,
    harga_jual DECIMAL(12,2) NOT NULL DEFAULT 0,
    stok INTEGER NOT NULL DEFAULT 0,
    satuan VARCHAR(20) DEFAULT 'pcs',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Tabel Servis
CREATE TABLE servis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nomor_servis VARCHAR(30) UNIQUE NOT NULL,
    kendaraan_id UUID NOT NULL REFERENCES kendaraan(id) ON DELETE RESTRICT,
    mekanik_id UUID REFERENCES users(id) ON DELETE SET NULL,
    keluhan TEXT NOT NULL,
    diagnosa TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'proses', 'selesai', 'diambil', 'batal')),
    total_biaya DECIMAL(12,2) DEFAULT 0,
    tanggal_masuk TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tanggal_selesai TIMESTAMP WITH TIME ZONE,
    tanggal_diambil TIMESTAMP WITH TIME ZONE,
    catatan TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Tabel Detail Servis (Sparepart yang digunakan dalam servis)
CREATE TABLE detail_servis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    servis_id UUID NOT NULL REFERENCES servis(id) ON DELETE CASCADE,
    sparepart_id UUID NOT NULL REFERENCES sparepart(id) ON DELETE RESTRICT,
    jumlah INTEGER NOT NULL DEFAULT 1 CHECK (jumlah > 0),
    harga_satuan DECIMAL(12,2) NOT NULL,
    subtotal DECIMAL(12,2) GENERATED ALWAYS AS (jumlah * harga_satuan) STORED,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index untuk performa query
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_pelanggan_nomor_telepon ON pelanggan(no_telepon);
CREATE INDEX idx_kendaraan_pelanggan_id ON kendaraan(pelanggan_id);
CREATE INDEX idx_kendaraan_nomor_polisi ON kendaraan(nomor_polisi);
CREATE INDEX idx_sparepart_kode ON sparepart(kode_sparepart);
CREATE INDEX idx_sparepart_is_active ON sparepart(is_active);
CREATE INDEX idx_servis_kendaraan_id ON servis(kendaraan_id);
CREATE INDEX idx_servis_mekanik_id ON servis(mekanik_id);
CREATE INDEX idx_servis_status ON servis(status);
CREATE INDEX idx_servis_tanggal_masuk ON servis(tanggal_masuk);
CREATE INDEX idx_detail_servis_servis_id ON detail_servis(servis_id);
CREATE INDEX idx_detail_servis_sparepart_id ON detail_servis(sparepart_id);

-- Trigger untuk update updated_at otomatis
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_pelanggan_updated_at BEFORE UPDATE ON pelanggan FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_kendaraan_updated_at BEFORE UPDATE ON kendaraan FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_sparepart_updated_at BEFORE UPDATE ON sparepart FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_servis_updated_at BEFORE UPDATE ON servis FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();