# DESIGN.md — Belajar Yuk!

Panduan sistem desain antarmuka untuk aplikasi Android **Belajar Yuk!** (**React Native + Expo**). Seluruh token dan komponen di bawah mengacu langsung pada konsep *soft-flat light mode* beraksen biru solid serta **10 ilustrasi UI** yang telah disetujui.

## 1. Prinsip Visual Inti

* **Light Mode Murni & Tenang:** Menggunakan latar putih bersih dan abu-abu sangat lembut agar nyaman dibaca dalam sesi belajar panjang.

* **Zero Gradient & Zero Shadow:** Dilarang menggunakan gradasi warna maupun bayangan (`elevation: 0`, `shadowOpacity: 0`). Pemisahan antar-elemen hanya menggunakan garis tepi tipis `1px` dan perbedaan warna permukaan yang halus.

* **Minimalis & Ramah Sentuh:** Setiap tombol dan elemen interaktif wajib memiliki area sentuh minimal `48×48dp` sesuai standar aksesibilitas Android.

## 2. Palet Warna (Proporsi 60-30-10)

| Peran | Token | Hex | Penggunaan | 
| ----- | ----- | ----- | ----- | 
| **60% — Latar Utama** | `bg.canvas` | `#FFFFFF` | Latar belakang utama seluruh layar | 
| **60% — Permukaan Sekunder** | `bg.surface` | `#F8FAFC` | Latar kartu sekunder, area input tidak aktif, track progress bar | 
| **30% — Teks Utama** | `text.primary` | `#0F172A` | Judul layar, judul materi, pertanyaan kuis | 
| **30% — Teks Tubuh** | `text.secondary` | `#475569` | Paragraf penjelasan materi, subjudul, deskripsi bab | 
| **30% — Teks Keterangan** | `text.muted` | `#64748B` | Placeholder input, durasi audio, metadata jenjang | 
| **30% — Garis Tepi** | `border.default` | `#E2E8F0` | Border `1px` kartu, input, pemisah header & Bottom Navigation | 
| **10% — Aksen Utama** | `accent.primary` | `#2563EB` | Tombol CTA utama, progress bar aktif, tab aktif, cincin avatar terpilih | 
| **10% — Aksen Ditekan** | `accent.pressed` | `#1D4ED8` | Status `pressed` pada tombol biru solid | 
| **10% — Aksen Lembut** | `accent.soft` | `#EFF6FF` | Sorotan paragraf audio aktif, badge kategori, chip jenjang terpilih | 
| **Semantik — Benar** | `status.success` | `#16A34A` / `#DCFCE7` | Ikon centang & latar panel umpan balik kuis benar | 
| **Semantik — Salah** | `status.error` | `#DC2626` / `#FEE2E2` | Indikator nyawa habis & latar panel umpan balik kuis salah | 

*(Seluruh pasangan teks di atas `#FFFFFF`, `#F8FAFC`, dan `#EFF6FF` memenuhi rasio kontras minimal WCAG AA `>= 4.5:1`.)*

## 3. Tipografi & Skala Jarak

### A. Keluarga Huruf

* **Utama:** `Plus Jakarta Sans` (Regular `400`, Medium `500`, SemiBold `600`, Bold `700`).

* **Fallback Sistem Android:** `Roboto`, `sans-serif`.

### B. Skala Tipografi

| Peran | Ukuran | Ketebalan | Line Height | Penggunaan | 
| ----- | ----- | ----- | ----- | ----- | 
| **H1 (Display)** | `24sp` | Bold (`700`) | `32sp` | Judul Onboarding, sapaan Beranda | 
| **H2 (Title)** | `20sp` | Bold (`700`) | `28sp` | Judul artikel materi, judul pertanyaan kuis | 
| **H3 (Section)** | `17sp` | SemiBold (`600`) | `24sp` | Judul header bar, sub-bagian beranda | 
| **Body (Bacaan)** | `15sp` | Regular (`400`) | `24sp` | Teks penjelasan materi, opsi jawaban | 
| **Label / Button** | `15sp` | SemiBold (`600`) | `20sp` | Teks tombol CTA, label form | 
| **Caption / Badge** | `12sp`–`13sp` | Medium (`500`) | `18sp` | Durasi audio, label kategori, tab navigasi | 

### C. Spacing & Radius (`4dp` Grid)

* **Padding Layar Horizontal:** `20dp`

* **Jarak Antar-Bagian:** `24dp`

* **Jarak Antar-Kartu:** `12dp`

* **Padding Internal Kartu:** `16dp`

* **Border Radius:**

  * `12dp`: Kartu materi, kartu bab, input form

  * `10dp`: Tombol aksi utama, kepingan kata (*word bank*)

  * `999dp`: Pill filter kategori, badge jenjang, avatar bulat, toggle switch

## 4. Tata Letak & Responsivitas Android

* **Orientasi Utama:** Portrait (`9:16`), menggunakan `SafeAreaView` di bagian atas dan bawah agar aman pada berbagai poni (*notch*) dan bilah navigasi gestur Android.

* **Struktur Layar Standar:**

  1. **Top Header (`56dp`):** Tombol kembali (`←`) di kiri, judul di tengah/kiri, ikon aksi (bookmark/info) di kanan, garis bawah `1px solid #E2E8F0`.

  2. **Scrollable Content:** Konten utama dengan `paddingHorizontal: 20dp` dan `paddingBottom` dinamis (bertambah `72dp` saat *Sticky Mini-Player* aktif).

  3. **Bottom Navigation Bar (`64dp`):** 4 tab tetap (**Beranda**, **Eksplorasi**, **Tersimpan**, **Pengaturan**), border atas `1px solid #E2E8F0`. Tab aktif memakai ikon dan teks `#2563EB`; tab non-aktif memakai `#64748B`.

## 5. Spesifikasi Komponen UI & Status Interaksi

### A. Tombol (Buttons)

* **Primary CTA (`Periksa`, `Mulai Belajar`, `Simpan Perubahan`):**

  * `default`: Latar `#2563EB`, teks `#FFFFFF`, tinggi `50dp`, radius `10dp`, `elevation: 0`.

  * `pressed`: Latar `#1D4ED8`.

  * `disabled`: Latar `#E2E8F0`, teks `#94A3B8`.

* **Secondary Outlined (`Dengarkan Materi • 04:30`, `Pilih dari Galeri`):**

  * `default`: Latar `#FFFFFF`, border `1px solid #2563EB`, teks & ikon `#2563EB`, radius `10dp` (atau `999dp` untuk tombol kecil).

  * `pressed`: Latar `#EFF6FF`.

### B. Kartu & Input Form

* **Kartu Umum:** Latar `#FFFFFF`, border `1px solid #E2E8F0`, radius `12dp`, padding `16dp`, `elevation: 0`.

* **Input Field (`Nama Lengkap`, `Umur`, `Search Bar`):**

  * `default`: Latar `#FFFFFF`, border `1px solid #E2E8F0`, tinggi `48dp`, radius `12dp`.

  * `focus`: Border berubah menjadi `1.5px solid #2563EB`.

### C. Sticky Mini-Player Audio (`LearnDetailScreen`)

* Menempel tepat di atas *Bottom Navigation Bar* dengan tinggi `68dp`, latar `#FFFFFF`, border atas `1px solid #E2E8F0`.

* Di tepi paling atas *mini-player* terdapat *seekbar* tipis `3dp` berwarna `#2563EB` di atas track `#E2E8F0`.

* Isi bilah: tombol Play/Pause bulat (`40×40dp`, `#2563EB`), tombol `-10s` dan `+10s`, judul singkat & waktu (`01:24 / 04:30`), serta pill kecepatan (`1x`) di sisi kanan.

* **Sorotan Paragraf Aktif:** Paragraf yang sedang dibacakan memakai latar `#EFF6FF`, radius `10dp`, dan padding `12dp`.

### D. Komponen Kuis Tebak Kata (`QuizScreen`)

* **Top Bar Kuis:** Ikon tutup (`×`), progress bar bulat tinggi `10dp` (`#2563EB` di atas `#E2E8F0`), dan ikon hati biru + angka sisa kesempatan.

* **Area Jawaban:** 2 garis horizontal `1px solid #E2E8F0` dengan jarak antar-baris `48dp`.

* **Kepingan Kata (*Word Chips*):**

  * Di *Bank Kata*: Latar `#FFFFFF`, border `1px solid #E2E8F0`, radius `10dp`, tinggi minimal `42dp`.

  * Di *Area Jawaban (Terpilih)*: Latar `#FFFFFF`, border `1.5px solid #2563EB`, teks `#2563EB`.

* **Panel Umpan Balik Instan:** Muncul dari bawah menutupi tombol *Periksa* dengan latar `#DCFCE7` (benar) atau `#FEE2E2` (salah), menampilkan penjelasan fakta singkat dan tombol lanjut.

### E. Pemilih Avatar & Galeri (`EditProfileScreen`)

* Pratinjau avatar utama berukuran `96×96dp` bulat penuh dengan border `2px solid #E2E8F0`.

* Grid **3 kolom × 2 baris** untuk **6 avatar bawaan** (`76×76dp` per item): baris atas 3 karakter laki-laki, baris bawah 3 karakter perempuan.

* **Avatar Terpilih:** Border `2px solid #2563EB` disertai lencana centang bulat biru (`22×22dp`) di sudut kanan bawah.