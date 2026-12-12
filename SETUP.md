# Panduan Setup — Belajar Yuk!

Panduan ini menjelaskan langkah menyiapkan lingkungan **Backend API (Vercel + Neon PostgreSQL)** dan **Aplikasi Android (React Native + Expo)**, termasuk cara kompilasi APK otomatis melalui **GitHub Actions** tanpa harus menjalankan Expo atau Android Studio di laptop.

## 1. Prasyarat

- **Git** & akun **GitHub**
- **Node.js** versi `20.x` (opsional di laptop jika hanya mengedit kode lalu *push* ke GitHub)
- **Vercel CLI** (`npm i -g vercel`) untuk deploy backend
- Akun **Neon** (PostgreSQL) dan **Vercel**

---

## 2. Setup Backend API (Vercel + Neon PostgreSQL)

> **Catatan Keamanan:** Kredensial `DATABASE_URL` dari Neon PostgreSQL **hanya** boleh dipasang di folder `backend/` dan *Environment Variables* Vercel. Jangan pernah memasukkannya ke folder `mobile/`.

1. **Siapkan Database Neon:**
   - Buat proyek baru di dashboard Neon dan salin *connection string* PostgreSQL (`DATABASE_URL`).
   - Jalankan skema tabel awal (`users`, `user_progress`, `catalog_versions`) melalui SQL Editor Neon.

2. **Konfigurasi Environment Backend:**
   Masuk ke folder `backend/`, instal dependensi, lalu buat file `.env`:
   ```bash
   cd backend
   npm install
   cp .env.example .env
   ```
   Isi `.env` dengan variabel berikut:
   ```env
   DATABASE_URL="postgresql://user:password@ep-xxxx.ap-southeast-1.aws.neon.tech/belajaryuk?sslmode=require"
   JWT_SECRET="ganti-dengan-string-acak-minimal-32-karakter"
   ```

3. **Deploy ke Vercel:**
   - Jalankan `vercel --prod` dan pastikan `DATABASE_URL` serta `JWT_SECRET` sudah didaftarkan di *Settings → Environment Variables* pada dashboard Vercel.

---

## 3. Pipeline Konten & Audio (Sebelum Push/Build)

1. **Kompresi Audio Google AI Studio:**
   Konversi file `.wav` hasil ekspor Google AI Studio ke `.mp3` (`64–96 kbps`) atau `.opus` agar ukuran APK dan kuota unduhan tetap hemat.
2. **Bersihkan Metadata Sumber (`_audit`):**
   Jalankan skrip pembersih di folder `curation/` sebelum menyalin file JSON materi ke `mobile/src/assets/data/` atau mengunggahnya ke server pembaruan:
   ```bash
   node curation/strip-sources.js
   ```

---

## 4. Build Otomatis via GitHub Actions (Tanpa Menjalankan Expo di Laptop)

Jika laptop tidak kuat menjalankan Expo, Android Studio, atau proses kompilasi Gradle, gunakan workflow **`.github/workflows/android-build.yml`**:

1. **Simpan File Workflow:**
   Letakkan `android-build.yml` di dalam folder `.github/workflows/android-build.yml` pada repositori GitHub Anda.
2. **Atur URL API di GitHub:**
   Buka repositori GitHub Anda → **Settings → Secrets and variables → Actions → Variables**, lalu tambahkan:
   - `EXPO_PUBLIC_API_URL` = `https://api-belajaryuk.vercel.app`
3. **Push Kode dari Laptop:**
   ```bash
   git add .
   git commit -m "feat: update belajar yuk"
   git push origin main
   ```
4. **Proses Otomatis di Cloud:**
   GitHub Actions otomatis menjalankan:
   - **CI Check:** `tsc --noEmit` (cek TypeScript), audit keamanan (memastikan tidak ada `DATABASE_URL` di `mobile/`), dan pengecekan agar metadata `_audit` tidak bocor ke data publik.
   - **Build APK:** `npx expo prebuild --platform android` + `./gradlew assembleRelease`.
5. **Unduh & Tes di HP Android:**
   Setelah status workflow berwarna hijau di tab **Actions**, buka workflow tersebut lewat browser di HP Android Anda, unduh **`belajar-yuk-android-apk`** di bagian **Artifacts**, ekstrak, lalu instal file `.apk` langsung di HP.

---

## 5. Alternatif: Menjalankan Lokal / EAS Build (Jika Spesifikasi Laptop Memadai)

- **Uji Lokal:** Masuk ke `mobile/`, jalankan `npm install` dan `npx expo start`, lalu pindai QR Code memakai **Expo Go**.
- **EAS Build:** Login via `eas login`, lalu jalankan `eas build -p android --profile preview` untuk menghasilkan `.apk` dari server Expo.
