# Product Requirements Document (`PRD.md`)

## 1. Tujuan & Masalah yang Diselesaikan
Menyediakan aplikasi web ringan dan andal bagi **Dinas Komunikasi dan Informatika Kota Surabaya** untuk mempratinjau dan menayangkan berkas **Video, Gambar, Dokumen Office (`PDF`, `DOCX`, `XLSX`, `PPTX`), dan Link URL** ke monitor atau TV **16:9 Landscape**, lengkap dengan bingkai header identitas resmi **Pemerintah Kota Surabaya**.

## 2. Pengguna & Alur Utama
- **Operator / Staf Diskominfo (Laptop):** Memilih atau mengunggah file/URL, memeriksa tampilan pratinjau, lalu mendorong tayangan ke layar TV Wall (`/wall`) atau langsung menampilkan laptop via HDMI/Cast ke TV dalam mode layar penuh.
- **Audiens / Peserta Rapat / Pengunjung (TV Landscape):** Melihat konten bersih dan tajam dalam bingkai resmi Diskominfo Kota Surabaya dengan jam WIB real-time.

## 3. Ruang Lingkup Fitur (MVP)
1. **Multi-Format Preview Engine:**
   - **Video:** MP4, WebM, MOV (play/pause, loop, mute/unmute, seek).
   - **Gambar:** PNG, JPG, JPEG, WebP, SVG (`Contain` vs `Cover`, zoom/fit).
   - **Office & PDF:** PDF native (`<iframe>` / `pdf.js`), DOCX (`mammoth` / konversi lokal), XLSX (`SheetJS` tabel rapi), PPTX (slide viewer / konversi PDF lokal via LibreOffice jika terpasang).
   - **Link URL:** Validasi `http://`/`https://`, iframe embed + deteksi fallback otomatis jika situs tujuan memblokir `X-Frame-Options`.
2. **Bingkai Identitas Resmi:**
   - Header resmi dengan **Logo Pemerintah Kota Surabaya** (`assets/logo-pemkot-surabaya.svg`), teks **Dinas Komunikasi dan Informatika Kota Surabaya**, judul berkas aktif, dan jam WIB real-time.
   - Opsi toggle `Mode Bingkai Resmi` vs `Fullscreen Penuh` + auto-hide kontrol saat mouse diam di TV.
3. **Sinkronisasi Dual-Screen (`/panel` -> `/wall`):**
   - Mendukung pemakaian 1 layar langsung (mirror/extend) maupun 2 perangkat di jaringan LAN (laptop kendali + PC/Smart TV buka `/wall`).

## 4. `GLOSSARY`
- **TV Wall Stage (`/wall`):** Kanvas layar penuh rasio 16:9 Landscape dengan header resmi Diskominfo Surabaya untuk monitor atau TV presentasi.
- **Ruang Kendali (`/`):** Antarmuka operator untuk memilih sumber media/dokumen/URL, mengatur rasio tampil, dan mengendalikan layar TV Wall.
- **Fallback Kiosk URL:** Mekanisme pengaman saat tautan eksternal menolak dimuat dalam `<iframe>` akibat header `X-Frame-Options` atau `CSP frame-ancestors`.

## 5. Data Terverifikasi (`[stated]`)
- Instansi: `Dinas Komunikasi dan Informatika Kota Surabaya` (`Pemerintah Kota Surabaya`)
- Logo Resmi: `assets/logo-pemkot-surabaya.svg` (dan `.png` cadangan)
- Orientasi Layar: `Landscape 16:9` (target `1920x1080` / `3840x2160`)
- Data belum ditentukan (`TODO_ASK_USER`): Alamat URL publik atau domain internal OPD jika ingin diakses lintas gedung, daftar URL default dashboard jika ada.
