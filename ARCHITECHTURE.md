# Arsitektur Sistem — Belajar Yuk!

Dokumen ini menjelaskan arsitektur teknis aplikasi **Belajar Yuk!**, meliputi alur komunikasi aman antara aplikasi Android dengan **Neon PostgreSQL** melalui **Vercel**, strategi penyimpanan *offline-first*, serta mekanisme pemisahan sumber fakta.

## 1. Gambaran Umum Arsitektur (3 Lapis)

Aplikasi Android **tidak pernah** terhubung langsung ke database PostgreSQL. Seluruh pertukaran data pengguna dan pembaruan katalog melewati API perantara di Vercel.

```
+-----------------------------------+
|   Android App (React Native/Expo) |
|                                   |
|  - UI (Soft-Flat Light Mode)      |
|  - expo-sqlite (Materi & Kuis)    |
|  - expo-file-system (Audio/Foto)  |
|  - expo-secure-store (Token JWT)  |
+-----------------+-----------------+
                  |
                  | HTTPS REST API (JSON + Bearer JWT)
                  v
+-----------------------------------+
|     Vercel Serverless Backend     |
|                                   |
|  - Validasi Input & Rate Limit    |
|  - Verifikasi JWT                 |
|  - Env: DATABASE_URL, JWT_SECRET  |
+-----------------+-----------------+
                  |
                  | TLS PostgreSQL Pool
                  v
+-----------------------------------+
|          Neon PostgreSQL          |
|                                   |
|  - Tabel: users, user_progress    |
|  - Tabel: catalog_versions        |
+-----------------------------------+

```

## 2. Strategi Offline-First di Perangkat Android

Agar aplikasi tetap responsif dan dapat dipakai belajar penuh tanpa koneksi internet:

| Jenis Data | Penyimpanan Lokal | Perilaku Offline vs Online | 
| ----- | ----- | ----- | 
| **Katalog Materi, Bab & Kuis** | `expo-sqlite` | Bundel awal dimuat dari aset aplikasi saat pertama kali dibuka. Saat *online* dan user menekan **Cek Pembaruan Materi**, aplikasi mengunduh *delta* JSON terbaru dan memperbarui tabel SQLite. | 
| **Profil Pengguna & Preferensi** | `AsyncStorage` | Disimpan lokal sejak Onboarding agar aplikasi langsung bisa dipakai tanpa login. Jika user login, data disinkronkan ke Neon PostgreSQL via API Vercel. | 
| **Foto Profil (Galeri)** | `expo-file-system` | Foto dari `expo-image-picker` dikompresi lalu disalin ke direktori dokumen internal aplikasi agar tidak hilang saat file asli di galeri dipindahkan. | 
| **Audio Materi (Google AI Studio)** | `expo-file-system` | File `.mp3`/`.opus` diunduh *on-demand* per topik saat *online* dan disimpan di penyimpanan lokal aplikasi sehingga dapat diputar *offline*. | 
| **Token Autentikasi (JWT)** | `expo-secure-store` | Disimpan di Android Keystore yang terenkripsi oleh sistem operasi. | 

## 3. Arsitektur Keamanan & Pencegahan Kebocoran Data

1. **Zero Database Credential di APK**:

   * File `.apk` dapat didekompilasi oleh pihak ketiga. Oleh karena itu, `DATABASE_URL` dan kredensial Neon **dilarang keras** berada di dalam kode React Native maupun `app.json`.

   * Koneksi ke Neon hanya dilakukan oleh **Vercel Serverless Functions** menggunakan *Environment Variables* terenkripsi di server.

2. **Isolasi Data Pengguna**:

   * Setiap endpoint perubahan profil atau progres (`/api/profile`, `/api/progress`) wajib memverifikasi token JWT dan mengekstrak `user_id` dari token tervalidasi—bukan mempercayai `user_id` mentah dari *request body*.

3. **Pemisahan Sumber Fakta (`_audit` Stripper)**:

   * Di lingkungan kurasi internal, setiap materi memiliki objek `_audit` (`source_urls`, `verified_by`, `verified_at`) untuk memastikan konten berasal dari data asli.

   * Sebelum JSON masuk ke bundel APK atau endpoint publik Vercel, skrip pembersih menghapus seluruh properti `_audit` sehingga **sumber internal tidak pernah bocor atau tampil di aplikasi**.

## 4. Arsitektur Pemutar Audio & Kuis Interaktif

* **Audio Player (`Dengarkan Materi`)**:

  * Dikelola melalui satu *Global Audio Context* agar pemutaran tidak terputus saat pengguna menggulir artikel.

  * Apabila objek topik memiliki array `audio_timestamps` (`[section_id, start_sec, end_sec]`), posisi pemutaran saat ini memicu *state* sorotan paragraf biru muda (`#EFF6FF`) dan melakukan *auto-scroll* halus.

* **Mesin Kuis Interaktif**:

  * Seluruh logika evaluasi jawaban (*word bank*, *fill-in-the-blank*, *matching pairs*, dan *audio guess*) dijalankan secara lokal di sisi klien agar memberikan umpan balik instan (`< 50 ms`) tanpa bergantung pada jaringan.

  * Skor terbaik dan status ketuntasan dicatat langsung ke `expo-sqlite`, lalu masuk antrean sinkronisasi (*background sync*) saat perangkat kembali *online* (jika pengguna masuk dengan akun).