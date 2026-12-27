# FlipPlay — UAP Pemrograman Web

Aplikasi platform katalog konten **FlipPlay** yang terdiri dari Backend REST API (Laravel) dan Frontend UI/UX (HTML, Tailwind CSS CDN, & Vanilla JavaScript).

## Struktur Proyek
- `demo_modul5_web/` — Backend REST API (Laravel, JWT Auth, RBAC, Upload File, CORS)
- `flipplay_frontend/` — Frontend UI/UX (Katalog Publik, Login/Register, Creator Studio)

## Fitur Utama
- **Autentikasi JWT:** Register, Login, cek profil (`me`), dan Logout (blacklist token).
- **Role-Based Access Control (RBAC):** Membedakan akses `user` biasa dan `creator`.
- **Manajemen Konten (Creator Studio):** Upload file menggunakan `FormData`, Edit konten, dan Hapus konten.
- **Katalog Publik:** Menampilkan daftar konten dan media yang diambil langsung dari API backend.

## Akun Demo
- **Creator:** `creator@flipplay.test` | Password: `password123`
- **User Biasa:** `user@flipplay.test` | Password: `password123`

## Cara Menjalankan Proyek

### 1. Backend (`demo_modul5_web`)
1. Masuk ke folder `demo_modul5_web`.
2. Salin `.env.example` menjadi `.env`, lalu sesuaikan konfigurasi database MySQL.
3. Jalankan perintah berikut di terminal:
   ```bash
   composer install
   php artisan key:generate
   php artisan jwt:secret
   php artisan storage:link
   php artisan migrate --seed
   php artisan serve