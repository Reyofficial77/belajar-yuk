# Belajar Yuk!

**Belajar Yuk!** adalah aplikasi pembelajaran Android *open-source* berbasis **React Native (Expo)** dengan arsitektur *offline-first* dan desain *light mode* minimalis beraksen biru solid tanpa gradasi maupun bayangan.

Aplikasi ini membantu pelajar (SD, SMP, SMA/SMK, dan Mahasiswa) mempelajari **Bahasa**, **Mata Pelajaran** (mengacu Kurikulum Merdeka terbaru 2025–2026), dan **Sejarah** secara mendalam berbasis data fakta terverifikasi—dilengkapi fitur **Dengarkan Materi** (audio narasi) dan **Kuis Interaktif** tebak kata serta susun kalimat.

## Fitur Utama

- **Onboarding & Profil Pelajar**: Input nama, tingkat pendidikan, dan umur untuk menyesuaikan materi secara otomatis, dengan opsi login untuk sinkronisasi lintas perangkat.
- **Edit Profil & Avatar**: Pilihan **6 avatar bawaan** (3 laki-laki, 3 perempuan) atau unggah foto langsung dari **galeri perangkat**.
- **3 Pilar Belajar Terkurasi**: Materi **Bahasa**, **Mata Pelajaran** (termasuk Koding & Kecerdasan Artifisial), dan **Sejarah** yang disusun berdasarkan fakta valid (catatan sumber dikelola internal di luar aplikasi).
- **Dengarkan Materi (Offline-Ready)**: Pemutar audio *sticky mini-player* dengan kontrol kecepatan (`0.8x–1.5x`), lompat ±10 detik, sorotan paragraf aktif, dan unduhan *offline*.
- **Kuis Interaktif Tebak Kata**: Variasi soal *word bank* (susun kata), lengkapi kalimat, pasangkan kartu, dan tebak audio dengan umpan balik fakta instan.
- **Offline-First + Sync Aman**: Materi tersimpan di SQLite lokal agar tetap berjalan tanpa internet; sinkronisasi akun & progres ke **Neon PostgreSQL** dilakukan secara aman melalui **Vercel Serverless API**.
- **CI/CD GitHub Actions**: Pengecekan TypeScript, audit keamanan, dan kompilasi `.apk` otomatis di *cloud* setiap kali `git push`.

## Tech Stack

- **Mobile App:** React Native, Expo, TypeScript, React Navigation
- **Penyimpanan Lokal:** `expo-sqlite`, `AsyncStorage`, `expo-file-system`, `expo-secure-store`
- **Media & Native:** `expo-av`, `expo-image-picker`
- **Backend & Database:** Vercel Serverless Functions + Neon PostgreSQL
- **CI/CD & Build:** GitHub Actions (`expo prebuild` + Gradle APK / EAS Build)

## Struktur Direktori Proyek

```text
belajar-yuk/
├── .github/
│   └── workflows/
│       └── android-build.yml # CI check, audit keamanan & build APK otomatis
├── mobile/                   # Aplikasi Android React Native (Expo)
│   ├── src/
│   │   ├── screens/          # 10 layar utama (Onboarding, Home, Learn, Quiz, dll.)
│   │   ├── components/       # Komponen UI soft-flat & Sticky Mini-Player
│   │   ├── db/               # Skema & query expo-sqlite lokal
│   │   ├── services/         # Client API Vercel & sinkronisasi offline
│   │   └── assets/           # 6 avatar bawaan & bundel JSON materi awal
│   ├── app.json
│   └── package.json
├── backend/                  # Serverless API di Vercel (penghubung ke Neon PostgreSQL)
│   ├── api/                  # Endpoint /auth, /profile, /progress, /catalog
│   ├── db/                   # Skema SQL Neon PostgreSQL & koneksi pool
│   └── package.json
├── curation/                 # Data mentah + metadata sumber (_audit) & skrip pembersih
│   └── strip-sources.js      # Menghapus field _audit sebelum rilis ke mobile/server
├── PRD.md                    # Dokumen spesifikasi produk
├── DESIGN.md                 # Token & panduan komponen UI soft-flat
├── SETUP.md                  # Panduan instalasi, GitHub Actions & build APK
├── ARCHITECHTURE.md          # Rincian arsitektur sistem, keamanan & offline-first
├── ROADMAP.md                # Checklist pengembangan bertahap
└── LICENSE                   # Lisensi open-source (Apache-2.0 / MIT + CC BY-SA 4.0)
```

## Dokumentasi Terkait

- Spesifikasi Produk: `PRD.md`
- Panduan Desain UI: `DESIGN.md`
- Panduan Setup & GitHub Actions: `SETUP.md`
- Arsitektur Teknis & Keamanan: `ARCHITECHTURE.md`
- Roadmap Pengembangan: `ROADMAP.md`
- Lisensi Proyek: `LICENSE`
