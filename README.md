# MotoLogger Backend API

## Struktur Project

```
0065_API_MotoLog/
├── database/
│   ├── schema.sql                 # DDL 6 tabel PostgreSQL (users, pelanggan, kendaraan, servis, sparepart, detail_servis)
│   └── seed.sql                   # Data dummy siap demo (akun admin, mekanik, pelanggan, motor, sparepart)
├── src/
│   ├── config/
│   │   └── db.js                  # Koneksi Pool PostgreSQL (pg)
│   ├── middlewares/
│   │   ├── authMiddleware.js      # Verifikasi Access Token (JWT)
│   │   └── roleMiddleware.js      # Pembatasan akses role (admin, mekanik, pelanggan)
│   ├── controllers/
│   │   ├── authController.js      # Register, Login, Refresh Token, Logout
│   │   ├── userController.js      # CRUDS User & Mekanik + blokir hapus akun sendiri
│   │   ├── pelangganController.js # CRUDS Pelanggan + cek relasi 409 Conflict
│   │   ├── kendaraanController.js # CRUDS Kendaraan + filter otomatis per role
│   │   ├── sparepartController.js # CRUDS Sparepart + soft delete (is_active)
│   │   └── servisController.js    # CRUDS Servis + SQL Transaction detail_servis & potong stok
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── pelangganRoutes.js
│   │   ├── kendaraanRoutes.js
│   │   ├── sparepartRoutes.js
│   │   └── servisRoutes.js
│   └── app.js                     # Entry point server Express & registrasi routes
├── .env                           # Konfigurasi rahasia (wajib di-.gitignore)
├── .env.example                   # Template variabel environment untuk GitHub
├── .gitignore
├── package.json
└── README.md                      # Dokumentasi endpoint & progres mingguan
```

---

## Progress Mingguan

### 📅 Minggu 1 (30 Nov 2026) - Setup & Foundation
**Status: ✅ SELESAI**

#### Database Layer
- [x] **schema.sql** - 6 tabel PostgreSQL lengkap dengan:
  - `users` - Admin & Mekanik (role-based, UUID PK, timestamps, trigger updated_at)
  - `pelanggan` - Data customer (nama, telepon, email, alamat)
  - `kendaraan` - Motor pelanggan (merk, model, tahun, nopol, noka, nomesin, warna, cc, FK ke pelanggan)
  - `sparepart` - Inventori part (kode, nama, merk, kategori, harga beli/jual, stok, satuan, soft delete is_active)
  - `servis` - Transaksi servis (nomor servis unik, status workflow, total biaya, tanggal, FK ke kendaraan & mekanik)
  - `detail_servis` - Item sparepart per servis (FK ke servis & sparepart, jumlah, harga satuan, generated subtotal)
  - Index performa pada kolom FK & pencarian
  - Trigger auto-update `updated_at` pada semua tabel

- [x] **seed.sql** - Data demo siap pakai:
  - 3 users: 1 admin + 2 mekanik (password: `password123`)
  - 5 pelanggan dengan data lengkap
  - 7 kendaraan (beberapa pelanggan punya >1 motor)
  - 20 sparepart berbagai kategori (Oli, Filter, Busi, Rem, Ban, Kabel, Rantai, Cairan)
  - 5 servis dengan detail lengkap & stok terupdate

#### Config & Infrastructure
- [x] **config/db.js** - PostgreSQL connection pool (pg) dengan:
  - Pool config (max 20, idle timeout 30s)
  - Helper `query()` dengan logging durasi
  - Helper `getClient()` untuk transaksi manual
  - `testConnection()` untuk health check startup

#### Authentication & Authorization
- [x] **middlewares/authMiddleware.js**:
  - `authMiddleware` - Verify JWT access token, attach `req.user`
  - `optionalAuth` - Optional auth untuk endpoint public yang butuh user context
  - Error handling: missing token, invalid token, expired token, user not found, account disabled

- [x] **middlewares/roleMiddleware.js**:
  - Factory `roleMiddleware(...roles)` - RBAC flexible
  - Preset: `adminOnly`, `mekanikOnly`, `adminOrMekanik`
  - Resource-specific: `canManageUsers`, `canManagePelanggan`, `canManageKendaraan`, `canManageSparepart`, `canManageServis`

#### Controllers (6 modules)
- [x] **authController.js**:
  - `register` - Validasi unique username/email, bcrypt hash, generate access+refresh token
  - `login` - Verify credentials, return tokens + user profile
  - `refreshToken` - Verify refresh token, issue new access+refresh pair
  - `logout` - Client-side token discard
  - `getProfile` - Current user profile
  - `changePassword` - Verify current password, hash new

- [x] **userController.js** (Admin only):
  - `getAllUsers` - Pagination, search, filter role & is_active
  - `getUserById` - Detail user
  - `createUser` - Admin create mekanik/admin baru
  - `updateUser` - Protect self-disable & self-role-change
  - `deleteUser` - Block self-delete
  - `getMekanikList` - Dropdown untuk assign servis

- [x] **pelangganController.js**:
  - `getAllPelanggan` - Pagination + search nama/telepon/email
  - `getPelangganById` - Detail + nested kendaraan
  - `createPelanggan` - Unique phone & email check
  - `updatePelanggan` - Unique check exclude self
  - `deletePelanggan` - Block if has kendaraan/servis (409 Conflict)

- [x] **kendaraanController.js**:
  - `getAllKendaraan` - Pagination, search, filter pelanggan_id, join pelanggan info
  - `getKendaraanById` - Detail + riwayat servis (limit 10)
  - `createKendaraan` - Validate pelanggan exists, unique nopol & noka
  - `updateKendaraan` - Unique check exclude self
  - `deleteKendaraan` - Block if has servis
  - `getKendaraanByPelanggan` - List motor per customer

- [x] **sparepartController.js**:
  - `getAllSparepart` - Pagination, search, filter kategori & is_active (default true)
  - `getSparepartById` - Detail
  - `createSparepart` - Unique kode_sparepart
  - `updateSparepart` - Unique check exclude self
  - `deleteSparepart` - Soft delete if has detail_servis, hard delete if clean
  - `getKategoriList` - Distinct kategori untuk filter UI
  - `updateStok` - Tambah/kurang stok dengan validasi non-negatif

- [x] **servisController.js** (Core business logic):
  - `getAllServis` - Pagination, search, filter status/mekanik/date range, role-based (mekanik see own)
  - `getServisById` - Full detail + nested detail_servis dengan sparepart info
  - `createServis` - Admin membuat work order termasuk tanggal masuk, odometer, biaya jasa, penugasan mekanik, dan opsi detail sparepart; kalkulasi total dalam transaksi
  - `updateServis` - Admin mengoreksi work order; mekanik yang ditugaskan hanya boleh mengubah status dan detail sparepart; perubahan stok dan total biaya dalam transaksi
  - `deleteServis` - Admin menghapus pesanan berstatus menunggu/batal dan mengembalikan stok sparepart
  - `updateStatus` - Workflow status + auto timestamp (selesai→tanggal_selesai, diambil→tanggal_diambil)
  - `getServisStats` - Ringkasan count per status + total pendapatan + bulanan 12 bulan

#### Routes (6 modules)
- [x] **authRoutes.js** - `/api/auth/*` (public: register, login, refresh; protected: profile, change-password)
- [x] **userRoutes.js** - `/api/users/*` (admin: CRUD; mekanik: list)
- [x] **pelangganRoutes.js** - `/api/pelanggan/*` (admin/mekanik: CRUD)
- [x] **kendaraanRoutes.js** - `/api/kendaraan/*` (admin/mekanik: CRUD + by pelanggan)
- [x] **sparepartRoutes.js** - `/api/sparepart/*` (admin: CRUD; mekanik: read + update stok)
- [x] **servisRoutes.js** - `/api/servis/*` (Admin: CRUD/search; Mekanik: daftar/detail pesanan sendiri, status, dan detail sparepart pada pesanan yang ditugaskan; pelanggan: riwayat sendiri)

#### App Entry & Config
- [x] **src/app.js** - Express setup:
  - CORS, JSON parser, request logging
  - Health check `/health`
  - API index `/api`
  - Route mounting dengan prefix `/api`
  - 404 & global error handler
  - Startup DB connection test

- [x] **package.json** - Dependencies: express, pg, bcryptjs, jsonwebtoken, dotenv, cors, express-validator, uuid | Dev: nodemon, jest, supertest
- [x] **.env / .env.example** - DB, JWT, Server, CORS config
- [x] **.gitignore** - node_modules, .env, logs, IDE, build, coverage

#### Verifikasi
- [x] `npm install` - 413 packages installed
- [x] Syntax check all JS files - PASS

---

### 📅 Minggu 2 (Target) - Testing & Documentation
**Status: ⏳ BELUM MULAI**

- [x] Memastikan backend dengan frontend terintegrasi
- [x] Testing fitur Registrasi & Login
- [x] Membedakan dashboard admin, mekanik, pelanggan.

---

### 📅 Minggu 3 (Target) - Advanced Features
**Status: ⏳ BELUM MULAI**

- [ ] File upload (foto kendaraan, struk servis)
- [ ] Notifikasi (WhatsApp/Email) untuk status servis
- [ ] Dashboard analytics (pendapatan, sparepart paling laku, mekanik produktif)
- [ ] Export PDF/Excel laporan servis & stok
- [x] Membuat dashboard mekanik sesuai pesanan admin 

---

### 📅 Minggu 4 (Target) - Production Ready
**Status: ⏳ BELUM MULAI**

- [ ] Dockerfile & docker-compose.yml
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Migration system (node-pg-migrate)
- [ ] Logging production (winston + rotation)
- [ ] Monitoring (health, metrics, alerting)
- [ ] Load testing & optimization

---

## Endpoint Summary

| Module | Base Path | Key Endpoints |
|--------|-----------|---------------|
| Auth | `/api/auth` | `POST /register`, `POST /login`, `POST /refresh`, `GET /profile`, `PUT /change-password` |
| Users | `/api/users` | `GET /`, `GET /mekanik`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` |
| Pelanggan | `/api/pelanggan` | `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` |
| Kendaraan | `/api/kendaraan` | `GET /`, `GET /pelanggan/:pelangganId`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` |
| Sparepart | `/api/sparepart` | `GET /`, `GET /kategori`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/stok`, `DELETE /:id` |
| Servis | `/api/servis` | `GET /`, `GET /stats`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/status`, `DELETE /:id` |

---

## Default Credentials (Seed Data)

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `password123` |
| Mekanik | `mekanik1` | `password123` |
| Mekanik | `mekanik2` | `password123` |

---

## Quick Start

```bash
cd 0065_API_MotoLog
cp .env.example .env
# Edit .env sesuaikan DB credentials
npm install
npm run dev
# Server: http://localhost:3000
# Health: http://localhost:3000/health
# API: http://localhost:3000/api
```

---

## Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: PostgreSQL 14+ (pg driver)
- **Auth**: JWT (Access 15m + Refresh 7d), bcryptjs
- **Validation**: express-validator
- **Testing**: Jest + Supertest
- **Dev**: Nodemon, dotenv
