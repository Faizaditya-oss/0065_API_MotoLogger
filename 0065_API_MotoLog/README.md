# MotoLogger Backend

Backend Express terhubung ke PostgreSQL melalui `.env` di folder ini. Jangan menaruh kredensial database di aplikasi Android atau mengunggah `.env`.

## Jalankan secara lokal

1. Atur `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_ACCESS_SECRET`, dan `JWT_REFRESH_SECRET` di `.env`.
2. Untuk database baru dari skema awal, jalankan `npm run db:migrate` untuk migrasi registrasi pelanggan.
3. Untuk menambahkan penonaktifan pelanggan pada database proyek yang sudah berjalan, jalankan `npm run db:migrate:customer-deactivation` menggunakan akun PostgreSQL pemilik tabel `pelanggan` atau administrator database. Migrasi ini hanya menambah kolom `pelanggan.is_active` dan indeks; data lama tetap aktif. Jangan jalankan `schema.sql` pada database berisi data karena file tersebut memiliki `DROP TABLE`.
4. Jalankan API dengan `npm start` (default port 3000).
5. Pastikan `/health` merespons dan `/api` menunjukkan API aktif.

API memakai prefix `/api`. Base URL emulator Android default adalah `http://10.0.2.2:3000/api/`; ubah `MOTOLOG_API_BASE_URL` di `local.properties` jika port atau host berbeda.

Registrasi publik hanya membuat akun pelanggan. Akun admin dan mekanik dibuat oleh admin.

> Jangan jalankan `database/schema.sql` pada database yang sudah berisi data karena skrip itu menghapus tabel terlebih dahulu.
