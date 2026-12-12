# ROADMAP — Belajar Yuk!

Daftar periksa pengerjaan bertahap untuk aplikasi Android **Belajar Yuk!** (mengacu pada spesifikasi fitur di `PRD.md` dan arsitektur di `ARCHITECHTURE.md`).

---

## Fase 1 — Setup & Fondasi Proyek

- [ ] Inisialisasi struktur monorepo (`mobile/`, `backend/`, `curation/`, `.github/workflows/`) sesuai `README.md`
- [ ] Setup workflow **GitHub Actions** (`.github/workflows/android-build.yml`) untuk *CI check* TypeScript, audit keamanan, dan build APK otomatis di *cloud*
- [ ] Setup proyek **React Native + Expo (TypeScript)** di `mobile/` dan konfigurasi `@react-navigation/native` (`NativeStack` + `BottomTabs`)
- [ ] Siapkan token desain *soft-flat* di `mobile/` (light mode `#FFFFFF` / `#F8FAFC`, aksen `#2563EB`, border `1px #E2E8F0`, `elevation: 0`, `shadowOpacity: 0`) sesuai `DESIGN.md`
- [ ] Setup skema database lokal `expo-sqlite` (`subjects`, `topics`, `quiz_items`, `user_progress`) serta `AsyncStorage` untuk profil awal
- [ ] Setup proyek **Vercel Serverless API** di `backend/` dan hubungkan ke **Neon PostgreSQL** menggunakan *Environment Variables* (`DATABASE_URL`, `JWT_SECRET`) sesuai `SETUP.md`
- [ ] Buat skrip pembersih metadata sumber (`curation/strip-sources.js`) untuk menghapus field `_audit` sebelum rilis data publik

---

## Fase 2 — Fitur Inti (MVP / Prioritas P0)

- [ ] **F-01 — Onboarding & Profil Awal:** Implementasi `OnboardingScreen` (input Nama, Tingkat Pendidikan, Umur) + validasi sebelum masuk Beranda
- [ ] **F-02 — Edit Profil, Avatar & Galeri:** Implementasi `EditProfileScreen` dengan 6 avatar bawaan (3 laki-laki, 3 perempuan) dan unggah foto lokal via `expo-image-picker` + `expo-file-system`
- [ ] **F-04 — Beranda & 3 Pilar Materi:** Implementasi `HomeScreen` (status *Offline Siap*, kartu *Lanjutkan Belajar*, dan akses Bahasa, Mata Pelajaran Kurikulum Merdeka 2025–2026, serta Sejarah)
- [ ] **F-05 — Eksplorasi & Pencarian Lokal:** Implementasi `ExploreScreen` dengan pencarian SQLite *real-time* dan filter kategori/jenjang
- [ ] **F-06 — Detail Materi & Sumber Tersembunyi:** Implementasi `SubjectDetailScreen` dan `LearnDetailScreen` dengan struktur fakta lengkap serta linimasa Sejarah tanpa menampilkan sumber internal
- [ ] **F-07 — Dengarkan Materi (Audio Player):** Integrasi `expo-av` untuk pemutar *Sticky Mini-Player* global, kecepatan putar (`0.8x–1.5x`), ±10 detik, sorotan paragraf aktif, dan unduh audio *offline*
- [ ] **F-08 — Kuis Interaktif Tebak Kata:** Implementasi `QuizScreen` (tipe soal *word bank*, *fill-in-the-blank*, *matching pairs*, dan tebak audio) lengkap dengan bilah progres, kesempatan, dan panel umpan balik instan
- [ ] **F-09 — Tersimpan & Statistik Progres:** Implementasi `SavedScreen` untuk *bookmark*, riwayat baca, jumlah materi selesai, dan pengelolaan audio *offline*
- [ ] **F-10 — Sinkronisasi Pembaruan Materi:** Implementasi `SettingsScreen` untuk cek versi katalog (`manifest.json`) dari Vercel saat *online* dan pembaruan *delta* ke SQLite lokal

---

## Fase 3 — Polish, Keamanan, QA & Build APK

- [ ] Audit keamanan APK (otomatis di GitHub Actions & manual): pastikan tidak ada kredensial Neon PostgreSQL atau `DATABASE_URL` di dalam kode `mobile/`
- [ ] Pengujian mode **100% Offline** (baca materi, putar audio terunduh, kerjakan kuis, ubah profil) di perangkat Android fisik
- [ ] Pengujian UI & aksesibilitas: cek *SafeAreaView* di berbagai ukuran layar Android, area sentuh minimal `48×48dp`, dan kontras teks WCAG AA
- [ ] Konversi & kompresi paket audio awal Google AI Studio (`.mp3`/`.opus`) serta verifikasi output `curation/strip-sources.js`
- [ ] Uji hasil kompilasi `.apk` dari **GitHub Actions Artifacts** di perangkat Android fisik

---

## Fase 4 — Pasca-MVP (Prioritas P1 / P2)

- [ ] **F-03 — Autentikasi Opsional & Sync Cloud (P1):** Implementasi `AuthScreen` (Daftar/Masuk via Vercel API), penyimpanan token terenkripsi di `expo-secure-store`, dan sinkronisasi dua arah profil serta progres ke Neon PostgreSQL
- [ ] Penambahan paket konten lanjutan (bahasa tambahan, bab mata pelajaran lanjutan, dan periode sejarah dunia) melalui pembaruan katalog *online*
- [ ] Kontrol pemutar audio di layar kunci dan panel notifikasi Android (integrasi `react-native-track-player` jika dibutuhkan di luar `expo-av`)
- [ ] Build versi rilis `.aab` untuk distribusi di Google Play Store