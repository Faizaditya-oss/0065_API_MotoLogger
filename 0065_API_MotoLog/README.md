# MotoLogger Backend

Backend Express terhubung ke PostgreSQL melalui `.env` di folder ini. Jangan menaruh kredensial database di aplikasi Android atau mengunggah `.env`.

## Jalankan secara lokal

1. Atur `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_ACCESS_SECRET`, dan `JWT_REFRESH_SECRET` di `.env`.
2. Jika database dibuat dari skema awal, terapkan migrasi tambahan satu kali dengan `npm run db:migrate`. Migrasi ini menambah role pelanggan, relasi akun-profil, dan kolom SRS yang kurang tanpa menjalankan ulang `schema.sql` yang berisi `DROP TABLE`.
3. Jalankan API dengan `npm start` (default port 3000).
4. Pastikan `/health` merespons dan `/api` menunjukkan API aktif.

API memakai prefix `/api`. Base URL emulator Android default adalah `http://10.0.2.2:3000/api/`; ubah `MOTOLOG_API_BASE_URL` di `local.properties` jika port atau host berbeda.

Registrasi publik hanya membuat akun pelanggan. Akun admin dan mekanik dibuat oleh admin.

> Jangan jalankan `database/schema.sql` pada database yang sudah berisi data karena skrip itu menghapus tabel terlebih dahulu.