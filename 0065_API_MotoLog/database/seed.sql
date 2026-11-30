-- Seed Data untuk MotoLogger
-- Data dummy siap demo: akun admin, mekanik, pelanggan, motor, sparepart

-- Hapus data lama (urutan terbalik karena foreign key)
TRUNCATE TABLE detail_servis, servis, kendaraan, pelanggan, sparepart, users RESTART IDENTITY CASCADE;

-- 1. Users: Admin & Mekanik
-- Password default: "password123" (di-hash dengan bcrypt)
INSERT INTO users (username, email, password_hash, role, nama_lengkap, no_telepon, is_active) VALUES
('admin', 'admin@motologger.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 'Administrator Utama', '081234567890', true),
('mekanik1', 'mekanik1@motologger.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'mekanik', 'Budi Santoso', '081234567891', true),
('mekanik2', 'mekanik2@motologger.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'mekanik', 'Ahmad Wijaya', '081234567892', true);

-- 2. Pelanggan
INSERT INTO pelanggan (nama_lengkap, no_telepon, email, alamat) VALUES
('Andi Pratama', '082134567890', 'andi@email.com', 'Jl. Sudirman No. 10, Jakarta Pusat'),
('Siti Rahayu', '082134567891', 'siti@email.com', 'Jl. Thamrin No. 25, Jakarta Pusat'),
('Rudi Hartono', '082134567892', 'rudi@email.com', 'Jl. Gatot Subroto No. 5, Jakarta Selatan'),
('Dewi Lestari', '082134567893', 'dewi@email.com', 'Jl. Kemang Raya No. 12, Jakarta Selatan'),
('Bambang Susilo', '082134567894', 'bambang@email.com', 'Jl. Casablanca No. 8, Jakarta Selatan');

-- 3. Kendaraan (5 pelanggan, beberapa punya >1 motor)
-- Pelanggan 1 (Andi): 2 motor
INSERT INTO kendaraan (pelanggan_id, merk, model, tahun, nomor_polisi, nomor_rangka, nomor_mesin, warna, cc) VALUES
((SELECT id FROM pelanggan WHERE no_telepon = '082134567890'), 'Honda', 'Beat FI', 2022, 'B 1234 ABC', 'MH1JFB123KT123456', 'JFB1E1234567', 'Merah', 110),
((SELECT id FROM pelanggan WHERE no_telepon = '082134567890'), 'Yamaha', 'NMAX', 2021, 'B 5678 DEF', 'MH1YNMAX123KT123456', 'NMAX1E1234567', 'Hitam', 155);

-- Pelanggan 2 (Siti): 1 motor
INSERT INTO kendaraan (pelanggan_id, merk, model, tahun, nomor_polisi, nomor_rangka, nomor_mesin, warna, cc) VALUES
((SELECT id FROM pelanggan WHERE no_telepon = '082134567891'), 'Suzuki', 'Address 125', 2023, 'B 9012 GHI', 'MH1ADR123KT123456', 'ADR1E1234567', 'Putih', 125);

-- Pelanggan 3 (Rudi): 1 motor
INSERT INTO kendaraan (pelanggan_id, merk, model, tahun, nomor_polisi, nomor_rangka, nomor_mesin, warna, cc) VALUES
((SELECT id FROM pelanggan WHERE no_telepon = '082134567892'), 'Honda', 'Vario 160', 2022, 'B 3456 JKL', 'MH1VAR123KT123456', 'VAR1E1234567', 'Biru', 160);

-- Pelanggan 4 (Dewi): 2 motor
INSERT INTO kendaraan (pelanggan_id, merk, model, tahun, nomor_polisi, nomor_rangka, nomor_mesin, warna, cc) VALUES
((SELECT id FROM pelanggan WHERE no_telepon = '082134567893'), 'Yamaha', 'Aerox 155', 2023, 'B 7890 MNO', 'MH1AER123KT123456', 'AER1E1234567', 'Kuning', 155),
((SELECT id FROM pelanggan WHERE no_telepon = '082134567893'), 'Honda', 'PCX 160', 2021, 'B 2345 PQR', 'MH1PCX123KT123456', 'PCX1E1234567', 'Silver', 160);

-- Pelanggan 5 (Bambang): 1 motor
INSERT INTO kendaraan (pelanggan_id, merk, model, tahun, nomor_polisi, nomor_rangka, nomor_mesin, warna, cc) VALUES
((SELECT id FROM pelanggan WHERE no_telepon = '082134567894'), 'Suzuki', 'GSX-R150', 2022, 'B 6789 STU', 'MH1GSX123KT123456', 'GSX1E1234567', 'Merah', 150);

-- 4. Sparepart
INSERT INTO sparepart (kode_sparepart, nama_sparepart, merk, kategori, harga_beli, harga_jual, stok, satuan, is_active) VALUES
('SP001', 'Oli Mesin 1L', 'Honda', 'Oli', 45000, 65000, 50, 'botol', true),
('SP002', 'Oli Mesin 1L', 'Yamaha', 'Oli', 48000, 70000, 40, 'botol', true),
('SP003', 'Filter Oli', 'Honda', 'Filter', 15000, 25000, 100, 'pcs', true),
('SP004', 'Filter Oli', 'Yamaha', 'Filter', 18000, 28000, 80, 'pcs', true),
('SP005', 'Busi NGK', 'NGK', 'Busi', 25000, 40000, 200, 'pcs', true),
('SP006', 'Busi Denso', 'Denso', 'Busi', 22000, 35000, 150, 'pcs', true),
('SP007', 'Kampas Rem Depan', 'Honda', 'Rem', 85000, 120000, 30, 'set', true),
('SP008', 'Kampas Rem Belakang', 'Honda', 'Rem', 75000, 110000, 25, 'set', true),
('SP009', 'Kampas Rem Depan', 'Yamaha', 'Rem', 90000, 125000, 20, 'set', true),
('SP010', 'Kampas Rem Belakang', 'Yamaha', 'Rem', 80000, 115000, 20, 'set', true),
('SP011', 'Ban Depan Tubeless', 'IRC', 'Ban', 350000, 450000, 15, 'pcs', true),
('SP012', 'Ban Belakang Tubeless', 'IRC', 'Ban', 400000, 500000, 10, 'pcs', true),
('SP013', 'Kabel Gas', 'Universal', 'Kabel', 25000, 40000, 60, 'pcs', true),
('SP014', 'Kabel Kopling', 'Universal', 'Kabel', 30000, 45000, 50, 'pcs', true),
('SP015', 'Filter Udara', 'Honda', 'Filter', 35000, 55000, 40, 'pcs', true),
('SP016', 'Filter Udara', 'Yamaha', 'Filter', 38000, 58000, 35, 'pcs', true),
('SP017', 'Rantai + Sproket Set', 'RK', 'Transmisi', 450000, 600000, 10, 'set', true),
('SP018', 'Kampas Kopling', 'Exedy', 'Kopling', 180000, 250000, 8, 'set', true),
('SP019', 'Cairan Rem DOT 4', 'Prestone', 'Rem', 40000, 60000, 30, 'botol', true),
('SP020', 'Coolant', 'Prestone', 'Radiator', 55000, 80000, 20, 'botol', true);

-- 5. Servis (Beberapa data servis untuk demo)
-- Servis 1: Andi - Beat FI - Ganti Oli & Filter
INSERT INTO servis (nomor_servis, kendaraan_id, mekanik_id, keluhan, diagnosa, status, total_biaya, tanggal_masuk, tanggal_selesai, catatan) VALUES
('SRV-202411001',
 (SELECT id FROM kendaraan WHERE nomor_polisi = 'B 1234 ABC'),
 (SELECT id FROM users WHERE username = 'mekanik1'),
 'Minta ganti oli dan filter oli rutin',
 'Oli sudah hitam pekat, filter oli kotor',
 'selesai',
 90000,
 '2024-11-10 09:00:00+07',
 '2024-11-10 10:30:00+07',
 'Ganti Oli Honda + Filter Oli Honda');

-- Servis 2: Siti - Address 125 - Service Berkala
INSERT INTO servis (nomor_servis, kendaraan_id, mekanik_id, keluhan, diagnosa, status, total_biaya, tanggal_masuk, tanggal_selesai, catatan) VALUES
('SRV-202411002',
 (SELECT id FROM kendaraan WHERE nomor_polisi = 'B 9012 GHI'),
 (SELECT id FROM users WHERE username = 'mekanik2'),
 'Service berkala 1000km, cek rem dan oli',
 'Oli normal, kampas rem depan tipis',
 'selesai',
 215000,
 '2024-11-11 10:00:00+07',
 '2024-11-11 12:00:00+07',
 'Ganti Oli Yamaha + Filter Oli Yamaha + Kampas Rem Depan Yamaha');

-- Servis 3: Rudi - Vario 160 - Ganti Busi & Filter Udara
INSERT INTO servis (nomor_servis, kendaraan_id, mekanik_id, keluhan, diagnosa, status, total_biaya, tanggal_masuk, tanggal_selesai, catatan) VALUES
('SRV-202411003',
 (SELECT id FROM kendaraan WHERE nomor_polisi = 'B 3456 JKL'),
 (SELECT id FROM users WHERE username = 'mekanik1'),
 'Mesin kasar, sulit distarter',
 'Busi sudah aus, filter udara kotor',
 'selesai',
 95000,
 '2024-11-12 08:30:00+07',
 '2024-11-12 09:45:00+07',
 'Ganti Busi NGK + Filter Udara Honda');

-- Servis 4: Dewi - Aerox 155 - Ganti Ban Belakang
INSERT INTO servis (nomor_servis, kendaraan_id, mekanik_id, keluhan, diagnosa, status, total_biaya, tanggal_masuk, catatan) VALUES
('SRV-202411004',
 (SELECT id FROM kendaraan WHERE nomor_polisi = 'B 7890 MNO'),
 (SELECT id FROM users WHERE username = 'mekanik2'),
 'Ban belakang bolong, minta ganti ban baru',
 'Ban belakang sudah tipis dan ada benda tajam tertusuk',
 'proses',
 500000,
 '2024-11-13 14:00:00+07',
 'Ganti Ban Belakang IRC');

-- Servis 5: Bambang - GSX-R150 - Ganti Oli, Filter, Busi
INSERT INTO servis (nomor_servis, kendaraan_id, mekanik_id, keluhan, diagnosa, status, total_biaya, tanggal_masuk, tanggal_selesai, catatan) VALUES
('SRV-202411005',
 (SELECT id FROM kendaraan WHERE nomor_polisi = 'B 6789 STU'),
 (SELECT id FROM users WHERE username = 'mekanik1'),
 'Service rutin besar 5000km',
 'Oli sudah hitam, busi mulai aus',
 'diambil',
 150000,
 '2024-11-14 09:00:00+07',
 '2024-11-14 11:00:00+07',
 'Ganti Oli Suzuki + Filter Oli Suzuki + Busi Denso');

-- 6. Detail Servis (Sparepart yang digunakan per servis)
-- Detail Servis 1: SRV-202411001 (Oli Honda + Filter Oli Honda)
INSERT INTO detail_servis (servis_id, sparepart_id, jumlah, harga_satuan) VALUES
((SELECT id FROM servis WHERE nomor_servis = 'SRV-202411001'),
 (SELECT id FROM sparepart WHERE kode_sparepart = 'SP001'), 1, 65000),
((SELECT id FROM servis WHERE nomor_servis = 'SRV-202411001'),
 (SELECT id FROM sparepart WHERE kode_sparepart = 'SP003'), 1, 25000);

-- Detail Servis 2: SRV-202411002 (Oli Yamaha + Filter Oli Yamaha + Kampas Rem Depan Yamaha)
INSERT INTO detail_servis (servis_id, sparepart_id, jumlah, harga_satuan) VALUES
((SELECT id FROM servis WHERE nomor_servis = 'SRV-202411002'),
 (SELECT id FROM sparepart WHERE kode_sparepart = 'SP002'), 1, 70000),
((SELECT id FROM servis WHERE nomor_servis = 'SRV-202411002'),
 (SELECT id FROM sparepart WHERE kode_sparepart = 'SP004'), 1, 28000),
((SELECT id FROM servis WHERE nomor_servis = 'SRV-202411002'),
 (SELECT id FROM sparepart WHERE kode_sparepart = 'SP009'), 1, 125000);

-- Detail Servis 3: SRV-202411003 (Busi NGK + Filter Udara Honda)
INSERT INTO detail_servis (servis_id, sparepart_id, jumlah, harga_satuan) VALUES
((SELECT id FROM servis WHERE nomor_servis = 'SRV-202411003'),
 (SELECT id FROM sparepart WHERE kode_sparepart = 'SP005'), 1, 40000),
((SELECT id FROM servis WHERE nomor_servis = 'SRV-202411003'),
 (SELECT id FROM sparepart WHERE kode_sparepart = 'SP015'), 1, 55000);

-- Detail Servis 4: SRV-202411004 (Ban Belakang IRC)
INSERT INTO detail_servis (servis_id, sparepart_id, jumlah, harga_satuan) VALUES
((SELECT id FROM servis WHERE nomor_servis = 'SRV-202411004'),
 (SELECT id FROM sparepart WHERE kode_sparepart = 'SP012'), 1, 500000);

-- Detail Servis 5: SRV-202411005 (Oli Suzuki + Filter Oli Suzuki + Busi Denso)
-- Catatan: Gunakan Oli Yamaha (SP002) sebagai pengganti Oli Suzuki, Filter Yamaha (SP004) sebagai pengganti Filter Suzuki
INSERT INTO detail_servis (servis_id, sparepart_id, jumlah, harga_satuan) VALUES
((SELECT id FROM servis WHERE nomor_servis = 'SRV-202411005'),
 (SELECT id FROM sparepart WHERE kode_sparepart = 'SP002'), 1, 70000),
((SELECT id FROM servis WHERE nomor_servis = 'SRV-202411005'),
 (SELECT id FROM sparepart WHERE kode_sparepart = 'SP004'), 1, 28000),
((SELECT id FROM servis WHERE nomor_servis = 'SRV-202411005'),
 (SELECT id FROM sparepart WHERE kode_sparepart = 'SP006'), 1, 35000);

-- Update stok sparepart setelah digunakan di servis (manual adjustment untuk demo)
-- SP001: 50 - 1 = 49
-- SP002: 40 - 2 = 38
-- SP003: 100 - 1 = 99
-- SP004: 80 - 2 = 78
-- SP005: 200 - 1 = 199
-- SP006: 150 - 1 = 149
-- SP009: 20 - 1 = 19
-- SP012: 10 - 1 = 9
-- SP015: 40 - 1 = 39
UPDATE sparepart SET stok = 49 WHERE kode_sparepart = 'SP001';
UPDATE sparepart SET stok = 38 WHERE kode_sparepart = 'SP002';
UPDATE sparepart SET stok = 99 WHERE kode_sparepart = 'SP003';
UPDATE sparepart SET stok = 78 WHERE kode_sparepart = 'SP004';
UPDATE sparepart SET stok = 199 WHERE kode_sparepart = 'SP005';
UPDATE sparepart SET stok = 149 WHERE kode_sparepart = 'SP006';
UPDATE sparepart SET stok = 19 WHERE kode_sparepart = 'SP009';
UPDATE sparepart SET stok = 9 WHERE kode_sparepart = 'SP012';
UPDATE sparepart SET stok = 39 WHERE kode_sparepart = 'SP015';