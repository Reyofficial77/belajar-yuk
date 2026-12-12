# Planning & Alur Aplikasi: Belajar Yuk!

Dokumen ini merangkum rancangan lengkap aplikasi **Belajar Yuk!**—aplikasi pembelajaran berbasis web (**React + Vite**) yang siap dikonversi menjadi aplikasi Android (**Web-to-APK**) dengan prinsip **offline-first**, berbasis **data fakta terverifikasi**, serta mengusung antarmuka **light mode** minimalis dengan **aksen biru tanpa gradasi dan bayangan**.

## 1. Ringkasan Konsep & Prinsip Inti

| Aspek | Ketentuan Rancangan | 
| ----- | ----- | 
| **Nama Aplikasi** | Belajar Yuk! | 
| **Target Pengguna** | Siswa SD, SMP, SMA/SMK, dan Mahasiswa (Kurikulum Merdeka terbaru 2025–2026) | 
| **Pilar Materi** | Bahasa, Mata Pelajaran (termasuk Koding & Kecerdasan Artifisial), dan Sejarah | 
| **Prinsip Konten** | 100% data asli & fakta terverifikasi (bukan asumsi); sumber dicatat internal dan **tidak ditampilkan di aplikasi** | 
| **Mode Akses** | **Offline-First** (baca materi, kuis, dan audio terunduh tanpa internet); **Online** hanya untuk mengunduh materi baru dan sinkronisasi akun opsional | 
| **Gaya Visual** | Light mode, warna aksen biru solid (`#2563EB`), minimalis elegan, **tanpa gradasi (*zero gradient*) dan tanpa bayangan (*zero shadow*)** | 
| **Teknologi** | React + Vite (`HashRouter`), IndexedDB + Cache Storage, konversi via Web-to-APK | 

## 2. Alur Aplikasi End-to-End (User Flow)

### A. Inisialisasi & Onboarding

1. **Pengecekan Penyimpanan Lokal**: Saat aplikasi dibuka, sistem memeriksa profil pengguna di `localStorage` / `IndexedDB`.

2. **Pengisian Profil Awal**: Jika belum ada data, pengguna diarahkan ke halaman **Onboarding** untuk mengisi:

   * **Nama**

   * **Tingkat Pendidikan** (SD, SMP, SMA/SMK, atau Mahasiswa)

   * **Umur**

3. **Login Opsional**: Tersedia tombol **Masuk / Daftar** jika pengguna ingin menyimpan progres secara daring untuk sinkronisasi lintas perangkat, atau langsung tekan **Mulai Belajar** tanpa akun.

4. **Penyesuaian Otomatis**: Tingkat pendidikan dan umur langsung digunakan untuk memfilter jenjang materi serta menyesuaikan kedalaman penjelasan di Beranda.

### B. Beranda & Eksplorasi Materi

1. **Beranda**: Menampilkan sapaan personal, kartu **Lanjutkan Belajar** (topik terakhir yang dibuka), indikator status penyimpanan (*Offline Siap* / *Pembaruan Tersedia*), serta akses cepat ke **3 Pilar Utama**:

   * **Bahasa**: Kosakata, tata bahasa, percakapan, dan pelafalan.

   * **Mata Pelajaran**: Mengacu pada struktur Kurikulum Merdeka terbaru (termasuk mata pelajaran wajib, pilihan, pendekatan pembelajaran mendalam, dan mapel Koding & Kecerdasan Artifisial).

   * **Sejarah**: Sejarah Indonesia dan Dunia yang disusun secara kronologis.

2. **Pencarian Instan**: Pengguna dapat mencari topik, kata kunci, atau bab secara *real-time* langsung dari database lokal (**IndexedDB**) tanpa memerlukan koneksi internet.

### C. Halaman Detail Materi & Fitur "Dengarkan Materi"

1. **Penjelasan Terstruktur**: Materi disajikan per bagian yang rapi: ringkasan konsep inti, uraian detail berbasis fakta, contoh nyata, dan poin rangkuman. Khusus **Sejarah** dilengkapi tampilan linimasa (*timeline*), dan khusus **Bahasa** dilengkapi daftar kosakata serta pelafalan.

2. **Tombol Dengarkan Materi**: Tepat di bawah judul dan estimasi waktu baca, tersedia tombol **Dengarkan Materi** beserta durasi audio (misalnya `04:30`).

3. **Pemutar Audio Mengambang (*Sticky Mini-Player*)**:

   * Muncul menempel rapi di atas *Bottom Navigation Bar* dengan garis tepi tipis `1px solid #E2E8F0` (tanpa bayangan).

   * Kontrol lengkap: **Play/Pause**, **Mundur/Maju 10 detik**, **Kecepatan Putar** (`0.8x`, `1x`, `1.25x`, `1.5x`), dan *progress bar* interaktif.

   * **Sorotan Paragraf Otomatis**: Jika penanda waktu (*timestamp*) tersedia di data materi, paragraf yang sedang dibacakan otomatis diberi latar biru muda lembut (`#EFF6FF`) dan layar bergulir pelan mengikuti narasi.

4. **Unduh Audio untuk Offline**: Pengguna dapat menekan tombol **Simpan Audio** saat *online* agar file narasi hasil generate **Google AI Studio** tersimpan di perangkat dan bisa diputar ulang kapan saja tanpa kuota.

### D. Kuis Interaktif (Tebak Kata & Uji Pemahaman)

Setelah selesai membaca atau mendengarkan materi, pengguna diarahkan ke sesi **Kuis Interaktif** yang dirancang ringkas, menantang, dan menyenangkan dengan mekanisme berikut:

1. **Variasi Tipe Soal**:

   * **Susun Kata / Kalimat (*Word Bank*)**: Pengguna mengetuk potongan kata atau frasa acak untuk menyusun jawaban yang benar (cocok untuk menyusun kalimat Bahasa, urutan rumus/definisi Mata Pelajaran, maupun kronologi peristiwa Sejarah).

   * **Tebak Kata & Lengkapi Kalimat (*Fill-in-the-Blank*)**: Menampilkan kalimat fakta dengan satu bagian kosong; pengguna memilih kata yang tepat dari pilihan atau mengetiknya langsung.

   * **Pasangkan Kartu (*Matching Pairs*)**: Dua kolom kartu yang harus dipasangkan dengan cepat—misalnya kosakata dengan artinya, istilah ilmiah dengan fungsinya, atau tokoh sejarah dengan peristiwanya.

   * **Dengarkan Lalu Tebak (*Audio-Based Quiz*)**: Memutar potongan audio pelafalan atau narasi singkat, lalu pengguna menebak kata atau menyusun jawaban yang sesuai.

2. **Bilah Progres & Sistem Kesempatan**:

   * Di bagian atas layar terdapat **Progress Bar** biru solid yang bertambah setiap kali soal terjawab benar.

   * Tersedia indikator **Kesempatan / Nyawa** (misalnya 3–5 kesempatan per sesi) atau skor ketuntasan agar pengguna membaca pertanyaan dengan teliti.

3. **Umpan Balik Instan (*Instant Feedback*)**:

   * Setelah menekan tombol **Periksa**, muncul panel bawah berwarna solid lembut: hijau muda jika jawaban benar, atau merah muda jika salah—langsung disertai penjelasan fakta singkat yang meluruskan jawaban sebelum pengguna menekan **Lanjut**.

4. **Ringkasan Akhir Sesi**:

   * Menampilkan persentase akurasi, jumlah jawaban benar, poin pencapaian, serta opsi **Ulangi Soal yang Salah** agar pemahaman benar-benar tuntas.

### E. Progres Lokal & Sinkronisasi Online

1. **Tersimpan & Progres**: Semua materi yang ditandai selesai, riwayat baca, skor kuis, dan *bookmark* tersimpan di perangkat.

2. **Pembaruan Materi**: Saat terhubung ke internet, pengguna dapat membuka menu **Pengaturan & Sync** (atau mengetuk notifikasi pembaruan di Beranda) untuk mengunduh paket materi terbaru tanpa harus memperbarui aplikasi APK.

## 3. Daftar Halaman Aplikasi (Sitemap)

| Halaman | Rute | Fungsi Utama | Mode Akses | 
| ----- | ----- | ----- | ----- | 
| **Onboarding** | `#/onboarding` | Input nama, tingkat pendidikan, umur, dan opsi login | Offline | 
| **Login / Daftar** | `#/auth` | Autentikasi opsional untuk sinkronisasi progres antarperangkat | Online | 
| **Beranda** | `#/` | Sapaan personal, lanjutkan belajar, status data, dan 3 pilar utama | Offline | 
| **Eksplorasi & Cari** | `#/explore` | Pencarian instan dan filter berdasarkan jenjang atau kategori | Offline | 
| **Daftar Bab / Topik** | `#/subject/:id` | Daftar bab per mata pelajaran, bahasa, atau periode sejarah | Offline | 
| **Detail Materi** | `#/learn/:topicId` | Penjelasan fakta terstruktur, pemutar audio, dan tombol unduh audio | Offline | 
| **Kuis Interaktif** | `#/quiz/:topicId` | Tebak kata, susun kalimat, pasangkan kartu, dan umpan balik instan | Offline | 
| **Tersimpan & Progres** | `#/saved` | Daftar *bookmark*, riwayat baca, dan statistik ketuntasan | Offline | 
| **Pengaturan & Sync** | `#/settings` | Ubah profil, kelola penyimpanan lokal/audio, cek pembaruan materi | Offline + Online | 

## 4. Arsitektur Data: Fakta Valid, Sumber Tersembunyi & Audio

### A. Pemisahan Lapisan Sumber Internal dan Publik

1. **Database / File Kurasi (Internal)**: Setiap materi yang diolah dari artikel, buku, atau referensi valid disimpan bersama objek `_audit` berisi `source_urls`, `reference_type`, `verified_by`, dan `verified_at`.

2. **Skrip Pembersih (*Build/Publish Stripper*)**: Sebelum paket JSON dimasukkan ke folder aset aplikasi atau diunggah ke server pembaruan, skrip otomatis membuang seluruh field `_audit`. Dengan begitu, **tidak ada tautan atau catatan sumber yang muncul di UI maupun di dalam file APK**.

### B. Pengelolaan Audio Google AI Studio

1. **Kompresi Ringan**: Hasil ekspor `.wav` dari Google AI Studio dikonversi ke **`.mp3` (64–96 kbps)** atau **`.opus`** agar ukuran file turun hingga 80–90% namun vokal tetap jernih.

2. **Strategi Unduh Bertahap**: Teks materi dasar dibundel langsung di APK agar siap pakai saat *offline*, sedangkan file audio dapat diunduh per topik (*on-demand*) dan disimpan sebagai *Blob* di **IndexedDB / Cache Storage** agar ukuran APK awal tetap kecil.

3. **Properti Audio di JSON Publik**:

   * `audio_url`: lokasi file audio

   * `audio_duration`: durasi total dalam detik

   * `audio_timestamps`: daftar `[id_paragraf, detik_mulai, detik_selesai]` untuk sorotan teks otomatis

   * `quiz_items`: daftar soal interaktif (tipe `word_bank`, `fill_blank`, `matching`, `audio_guess`) beserta penjelasan fakta singkat

## 5. Panduan Desain Minimalis & Konversi Web-to-APK

### A. Aturan Visual (*Soft-Flat Light Mode*)

* **Latar Utama**: Putih bersih (`#FFFFFF`) dan abu-abu sangat lembut (`#F8FAFC`) untuk permukaan kartu.

* **Aksen Utama**: Biru solid (`#2563EB`) untuk tombol aksi utama, *progress bar*, sorotan aktif, dan tab aktif, dipadukan dengan biru sangat muda (`#EFF6FF`) untuk latar sorotan teks/kartu terpilih.

* **Tanpa Gradasi & Tanpa Bayangan**: Gunakan garis tepi tipis `1px solid #E2E8F0` sebagai pemisah antar elemen agar tampilan terasa bersih, ringan, dan elegan.

### B. Kesiapan Web-to-APK Converter

* **Routing Aman WebView**: Gunakan `HashRouter` (`#/`) pada React Router agar perpindahan halaman tetap berjalan mulus tanpa *error 404* saat dijalankan secara lokal di WebView Android.

* **Navigasi Ramah Sentuh**: Gunakan **Bottom Navigation Bar** (Beranda, Eksplorasi, Tersimpan, Pengaturan) dengan area sentuh minimal `48×48px` agar nyaman digunakan dengan satu tangan.

* **Media Session API**: Daftarkan metadata audio ke `navigator.mediaSession` sehingga tombol Play/Pause tetap bisa dikontrol dari panel notifikasi Android saat mendengarkan materi.