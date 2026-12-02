# Task Checklist (`TASK.md`)

- [x] Salin aset resmi Logo Pemkot Surabaya & foto Balai Kota ke `public/assets/`
- [x] Buat & audit `design-style-preview.html` (`0 FAIL, 0 REFLEX, 0 WARN` via `sloplint.mjs`)
- [x] Inisialisasi `./AGENTS.md`, `USER_FLOW_AND_PAGE_ARCHITECTURE.md`, dan 12 file `readme-ai-agent/`
- [x] Bangun Ruang Kendali (`/panel`) & Layar TV Wall Landscape (`/`, `/wall`) + BroadcastChannel sync
- [x] Bangun halaman Admin Konten (`/admin`) untuk ubah logo, nama instansi, teks UI, urutan playlist, rotasi otomatis, & PIN lokal
- [x] Jadikan `/` full-screen bersih tanpa toolbar (`cleanDisplay`) + tambah motion 60fps pada logo header (`tv-logo-*`)
- [x] Upgrade `/admin`: pratinjau 16:9 langsung, upload berkas/URL, edit judul/URL/durasi per item, mode `Still` vs `Slide Show`, & 5 efek transisi (`Fade`, `Slide`, `Zoom`, `Reveal`, `Instan`)
- [x] Verifikasi `next build`, Vision QA interaktif (`/admin/` & `/`), & Git restore point `restore-verified-v4`
- [x] Tambah konverter otomatis embed URL (YouTube `watch`/`youtu.be`/`shorts`/`live`/`playlist`, Vimeo, Google Drive/Docs/Sheets/Slides, media langsung) & kontrol `Bisukan (Autoplay)`
- [x] Tambah pengaturan ukuran header (`compact` / `normal` / `large`) di `/admin` & kunci default akses `/admin` dengan password `"maszen"`
- [x] Hapus rute `/panel` dan gabungkan seluruh kendali (`Buka Jendela TV Wall (HDMI)`, `Fullscreen`, drag-drop berkas, Panduan 2 Layar) ke dalam satu halaman `/admin`
- [x] Tambah parameter lengkap teks berjalan di `/admin`: aktifkan bar, kecepatan (`10s–60s` / statis), durasi tayang (`0–300 dtk`), arah (`left`/`right`), ukuran (`sm`/`md`/`lg`), label kiri, & 4 tema warna
- [x] Tambah 5 template tampilan (`Standar Resmi`, `Komando Siku`, `Auditorium Emas`, `Studio Inset`, `Header Melayang`) & upload custom frame overlay (`PNG` / `WebP` / `SVG` / `MOV` / `WebM` + opsi `Fill`/`Contain`/`Cover`, `Blend Screen`, & `Opasitas`)
- [x] Hardening kompatibilitas Smart TV LG webOS (`postcss-tv-compat.cjs` + `lightningcss` Chrome 68 + layout absolut stage & fallback `100vh`)
- [x] Tambah pengaturan besar/kecil tampilan di layar (`displayScalePct` `70%–125%` + preset `85% / 95% / 100% / 115%`) di `/admin` & `WallFrameShell`
- [x] Upgrade ke Next.js Hybrid + Upstash Redis & Vercel Blob (`/api/wall-state/`, `/api/admin-auth/`, `/api/blob-token/`) untuk sinkronisasi lintas perangkat Laptop/HP -> Smart TV LG
