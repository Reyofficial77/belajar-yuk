# PRD — Belajar Yuk!

## 1. Ringkasan & Tujuan

* **Produk:** **Belajar Yuk!** adalah aplikasi pembelajaran Android *native* berbasis **React Native (Expo)** dengan arsitektur *offline-first* dan antarmuka *light mode* minimalis beraksen biru solid tanpa gradasi maupun bayangan.

* **Masalah & Solusi:** Banyak materi belajar ringkas kurang mendalam atau bercampur asumsi tanpa rujukan jelas. **Belajar Yuk!** menyajikan materi **Bahasa**, **Mata Pelajaran** (mengacu Kurikulum Merdeka terbaru 2025–2026), dan **Sejarah** dengan penjelasan detail berbasis data fakta terverifikasi (catatan sumber disimpan secara internal dan tidak ditampilkan di UI), dilengkapi fitur **Dengarkan Materi** (audio narasi dari Google AI Studio) serta **Kuis Interaktif** tebak kata dan susun kalimat.

* **Target Metrik Sukses:**

  * Onboarding selesai dalam `< 30 detik` (3 input wajib: nama, tingkat pendidikan, umur).

  * Seluruh materi teks, kuis, dan audio terunduh dapat diakses `100% offline` di perangkat Android.

  * Pencarian materi lokal di SQLite merespons dalam `< 150 ms`.

## 2. Target Pengguna & Peran

| Peran | Deskripsi | Hak Akses Utama | 
| ----- | ----- | ----- | 
| **Pelajar (Tanpa Akun / Default)** | Siswa SD, SMP, SMA/SMK, dan Mahasiswa yang langsung belajar dari perangkatnya. | Mengisi & mengubah profil lokal (termasuk avatar/galeri), membaca materi, mengunduh & memutar audio, mengerjakan kuis, bookmark, dan cek pembaruan materi. | 
| **Pelajar (Akun Terdaftar / Opsional)** | Pelajar yang memilih masuk/daftar agar progres tersinkronisasi lintas perangkat. | Seluruh hak akses Pelajar Default + sinkronisasi progres belajar, bookmark, dan profil ke server Vercel (Neon PostgreSQL) saat *online*. | 
| **Kurator Data (Internal / Luar UI)** | Pengelola konten yang mengolah artikel, buku, dan referensi valid sebelum rilis. | Mengelola data kurasi beserta metadata sumber (`_audit`), mengonversi audio Google AI Studio, dan menjalankan skrip pembersih sumber sebelum *publish*. | 

## 3. Ruang Lingkup (Scope)

* **In-Scope (MVP):**

  * Onboarding profil pelajar (Nama, Tingkat Pendidikan, Umur) + Login/Daftar opsional.

  * Edit Profil lengkap dengan **6 avatar bawaan** (3 laki-laki, 3 perempuan) dan opsi **ambil foto dari galeri** (`expo-image-picker`).

  * Beranda adaptif sesuai tingkat pendidikan, kartu *Lanjutkan Belajar*, status *Offline Siap*, dan 3 Pilar Utama (**Bahasa**, **Mata Pelajaran**, **Sejarah**).

  * Eksplorasi & pencarian instan berbasis SQLite lokal + filter kategori/jenjang.

  * Halaman Detail Materi dengan uraian fakta terstruktur, linimasa Sejarah, serta fitur **Dengarkan Materi** (*Sticky Mini-Player*, kontrol kecepatan, lompat ±10 detik, sorotan paragraf otomatis, dan unduh audio *offline*).

  * **Kuis Interaktif** (susun kata/*word bank*, lengkapi kalimat, pasangkan kartu, tebak audio) dengan bilah progres, sistem kesempatan, umpan balik fakta instan, dan ringkasan hasil.

  * Halaman Tersimpan & Progres (Bookmark, Riwayat, Statistik) serta Pengaturan & Sinkronisasi pembaruan materi *online*.

  * Backend API perantara di **Vercel** yang terhubung aman ke **Neon PostgreSQL** (tanpa koneksi langsung dari APK).

* **Out-of-Scope (Ditunda):**

  * Forum diskusi, komentar publik, atau fitur sosial antar pengguna.

  * Papan peringkat (*leaderboard*) global dan sistem gamifikasi berbayar/langganan.

  * Fitur pembuatan materi atau kuis oleh pengguna akhir.

## 4. Sitemap & Alur Utama

* **Daftar Layar (`React Navigation` — Stack & Bottom Tabs):**

   1. `OnboardingScreen` — Pengisian profil awal & tautan login opsional.

   2. `AuthScreen` — Masuk / Daftar akun opsional.

   3. `HomeScreen` — Beranda (sapaan, lanjutkan belajar, 3 pilar utama).

   4. `ExploreScreen` — Pencarian global & filter kategori/jenjang.

   5. `SubjectDetailScreen` — Daftar bab/topik per mata pelajaran, bahasa, atau periode sejarah.

   6. `LearnDetailScreen` — Detail materi teks terstruktur & pemutar audio (*Sticky Mini-Player*).

   7. `QuizScreen` — Kuis interaktif tebak kata & uji pemahaman.

   8. `SavedScreen` — Bookmark, riwayat baca, dan statistik ketuntasan.

   9. `SettingsScreen` — Pengaturan aplikasi, versi data, dan cek pembaruan materi *online*.

  10. `EditProfileScreen` — Edit profil, pilih 6 avatar bawaan atau gambar dari galeri.

* **Alur Inti Pengguna:**
  `Buka Aplikasi → Cek Profil Lokal → Onboarding (jika baru) → Beranda → Pilih Pilar/Cari Materi → Daftar Bab → Detail Materi (Baca / Dengarkan Audio) → Kuis Interaktif → Simpan Progres Lokal → Sync ke Vercel API / Unduh Materi (saat Online)`

## 5. Spesifikasi Fitur

| ID | Fitur | Prioritas | Deskripsi Singkat | Acceptance Criteria | 
| ----- | ----- | ----- | ----- | ----- | 
| **F-01** | **Onboarding & Profil Awal** | P0 | Form input Nama, Tingkat Pendidikan (`SD`, `SMP`, `SMA/SMK`, `Mahasiswa`), Umur, dan opsi login. | User wajib mengisi 3 field utama sebelum masuk Beranda; data tersimpan di `AsyncStorage`/SQLite dan langsung memfilter rekomendasi di Beranda. | 
| **F-02** | **Edit Profil, Avatar & Galeri** | P0 | Layar ubah profil dengan 6 pilihan avatar bawaan (3 laki-laki, 3 perempuan) serta ambil gambar dari galeri Android. | User dapat memilih salah satu dari 6 avatar atau memilih foto galeri lewat `expo-image-picker` (disimpan lokal via `expo-file-system`), lalu perubahan langsung tampil di Beranda dan Pengaturan. | 
| **F-03** | **Autentikasi Opsional & Sync Cloud** | P1 | Layar Masuk/Daftar dengan email & kata sandi melalui Backend API Vercel + token sesi di `expo-secure-store`. | User dapat belajar penuh tanpa login; jika login saat *online*, profil dan progres lokal tersinkronisasi aman ke Neon PostgreSQL melalui API Vercel. | 
| **F-04** | **Beranda & 3 Pilar Materi** | P0 | Dashboard ringkas berisi status *Offline Siap*, kartu *Lanjutkan Belajar*, dan akses ke Bahasa, Mata Pelajaran (Kurikulum Merdeka 2025–2026 termasuk Koding & KA), serta Sejarah. | Beranda memuat seluruh daftar kategori dari database lokal secara *offline*; mengetuk kartu pilar membuka daftar mata pelajaran/bahasa/periode yang sesuai jenjang user. | 
| **F-05** | **Eksplorasi & Pencarian Lokal** | P0 | Pencarian kata kunci dan filter chip (`Semua`, `Bahasa`, `Mata Pelajaran`, `Sejarah`) terhadap database SQLite lokal. | Mengetik kata kunci menampilkan hasil yang relevan secara *real-time* tanpa koneksi internet; filter kategori menyaring daftar secara akurat. | 
| **F-06** | **Detail Materi & Sumber Tersembunyi** | P0 | Tampilan penjelasan fakta mendalam yang terstruktur (konsep inti, uraian, contoh, rangkuman, serta linimasa khusus Sejarah). | Seluruh teks materi dirender rapi tanpa menampilkan URL, catatan kaki, atau metadata sumber internal (`_audit` tidak ada di bundel APK). | 
| **F-07** | **Dengarkan Materi (Audio Player)** | P0 | Pemutar audio hasil Google AI Studio (terkompresi `.mp3`/`.opus`) dengan *Sticky Mini-Player*, kecepatan `0.8x–1.5x`, ±10 detik, sorotan paragraf aktif, dan unduh *offline*. | Menekan *Dengarkan Materi* memutar audio dan memunculkan *mini-player* persisten; jika *timestamp* tersedia, paragraf aktif tersorot otomatis; audio terunduh tersimpan di `expo-file-system` dan dapat diputar *offline*. | 
| **F-08** | **Kuis Interaktif Tebak Kata** | P0 | Sesi kuis dengan tipe soal *word bank* (susun kata), *fill-in-the-blank*, *matching pairs*, dan tebak audio, lengkap dengan bilah progres, kesempatan, dan umpan balik instan. | User dapat menyusun/memilih jawaban, menekan *Periksa* untuk melihat panel benar/salah beserta penjelasan fakta singkat, dan melihat ringkasan akurasi di akhir sesi secara *offline*. | 
| **F-09** | **Tersimpan & Statistik Progres** | P0 | Layar untuk melihat materi yang di-*bookmark*, riwayat baca, jumlah materi selesai, dan daftar audio *offline*. | Menekan ikon bookmark di Detail Materi langsung menambah/menghapus item di halaman Tersimpan dan memperbarui hitungan statistik lokal. | 
| **F-10** | **Sinkronisasi Pembaruan Materi** | P0 | Mekanisme cek versi katalog (`manifest.json`) saat *online* untuk mengunduh materi dan kuis terbaru ke SQLite lokal. | Saat *offline*, tombol cek pembaruan menampilkan status koneksi tidak tersedia tanpa *crash*; saat *online* dan ada versi baru, materi baru terunduh dan langsung tersedia *offline*. | 

## 6. Model Data, Keamanan & Integrasi

* **Arsitektur Keamanan Backend (Vercel + Neon PostgreSQL):**

  * Aplikasi Android **dilarang keras** menyimpan `DATABASE_URL` atau kredensial Neon PostgreSQL secara langsung di dalam kode maupun bundel APK.

  * Aplikasi hanya berkomunikasi melalui **HTTPS REST API** ke server perantara di **Vercel** (Serverless Functions). Kredensial Neon PostgreSQL disimpan eksklusif di **Vercel Environment Variables**.

  * Autentikasi pengguna menggunakan token sesi (JWT) yang diverifikasi di sisi server Vercel dan disimpan terenkripsi di perangkat menggunakan **`expo-secure-store`**.

* **Entitas Utama (SQLite Lokal & Neon PostgreSQL):**

  * `UserProfile`: `id`, `email` (opsional), `name`, `education_level`, `age`, `avatar_type` (`preset` | `gallery`), `avatar_uri`, `updated_at`

  * `Subject`: `id`, `pillar` (`bahasa` | `mapel` | `sejarah`), `title`, `education_levels[]`, `total_topics`

  * `Topic`: `id`, `subject_id`, `title`, `summary`, `sections[]` (teks fakta terstruktur), `timeline[]` (opsional Sejarah), `audio_url`, `audio_duration`, `audio_timestamps[]`, `version` *(tanpa field `_audit`/sumber)*

  * `QuizItem`: `id`, `topic_id`, `type` (`word_bank` | `fill_blank` | `matching` | `audio_guess`), `prompt`, `audio_clip_url`, `options[]`, `correct_answer`, `fact_explanation`

  * `UserProgress`: `user_id`, `topic_id`, `is_completed`, `is_bookmarked`, `last_read_at`, `quiz_best_score`, `audio_local_uri`

* **Pipeline Kurasi Internal (Di Luar APK):**

  * Data mentah dari artikel/referensi disimpan dengan objek `_audit` (`source_urls`, `verified_by`, `verified_at`).

  * Skrip *build/publish* wajib menghapus seluruh key `_audit` sebelum file JSON masuk ke folder aset aplikasi maupun server pembaruan.

## 7. Kebutuhan Non-Fungsional & Tech Stack

* **Tech Stack:**

  * **Mobile App:** React Native + Expo (TypeScript).

  * **Navigasi:** `@react-navigation/native` (`NativeStackNavigator` + `BottomTabNavigator`).

  * **Penyimpanan Lokal & Keamanan:** `expo-sqlite` (katalog materi & kuis), `@react-native-async-storage/async-storage` (profil & preferensi), `expo-file-system` (audio & foto galeri *offline*), dan `expo-secure-store` (token autentikasi).

  * **Backend & Database Cloud:** Vercel Serverless API + **Neon PostgreSQL** (akses database 100% melalui server Vercel).

  * **Media & Native API:** `expo-av` (atau `react-native-track-player` untuk kontrol audio latar belakang) dan `expo-image-picker` (akses galeri).

  * **Build Android:** EAS Build untuk menghasilkan `.apk` siap instal dan `.aab` untuk Google Play Store.

* **Standar Desain & Performa:**

  * **Visual:** *Light mode* murni (`#FFFFFF` & `#F8FAFC`), aksen biru solid (`#2563EB`), *soft-flat* (`1px` border `#E2E8F0`), **0 gradasi** dan **0 bayangan (`elevation: 0`, `shadowOpacity: 0`)**.

  * **Mobile-First & Aksesibilitas:** Area sentuh minimal `48×48dp`, kontras teks memenuhi standar WCAG AA, dan mendukung `SafeAreaView` untuk berbagai rasio layar Android.