# Git Restore Points (`GIT-RESTORE-POINTS.md`)

| Tag | Commit | Tanggal | Ringkasan | Rollback Command |
|---|---|---|---|---|
| `restore-pre-build` | `0a9fa8c` | 2026-12-01 | Snapshot awal sebelum build Next.js 15 | `git reset --hard 0a9fa8c` |
| `restore-verified-v1` | `9d7ec3b` | 2026-12-01 | Build statis Next.js 15 (`/` & `/wall`) lolos `next build` & Vision QA 8 viewport (`360x800`–`1920x1080`) | `git reset --hard 9d7ec3b` |
| `restore-verified-v2` | `2201325` | 2026-12-01 | Tambah halaman Admin Konten (`/admin`), edit logo/teks/tema/playlist/PIN, lolos `next build` & Vision QA | `git reset --hard 2201325` |
| `restore-verified-v3` | `d416ff8` | 2026-12-01 | Jadikan `/` TV Wall full-screen bersih tanpa toolbar (`cleanDisplay`), pindah Ruang Kendali ke `/panel`, & tambah motion logo 60fps | `git reset --hard d416ff8` |
| `restore-verified-v4` | `c59511d` | 2026-12-01 | Upgrade `/admin` dengan pratinjau 16:9 langsung, upload/edit URL & durasi, mode `Still` vs `Slide Show`, & 5 efek transisi | `git reset --hard c59511d` |
| `restore-verified-v5` | `d37b558` | 2026-12-01 | Hilangkan pill nama file dari header TV Wall & bersihkan teks loading | `git reset --hard d37b558` |
| `restore-verified-v6` | `ac4f383` | 2026-12-01 | Konverter otomatis embed YouTube, Vimeo, Google Drive/Docs/Slides, & tautan media langsung | `git reset --hard ac4f383` |
| `restore-verified-v7` | `6e7f8b0` | 2026-12-01 | Tambah pengaturan ukuran header (`compact`/`normal`/`large`) + proteksi password default `"maszen"` di `/admin` | `git reset --hard 6e7f8b0` |
| `restore-verified-v8` | `1350ed9` | 2026-12-01 | Hapus `/panel` dan gabungkan seluruh kendali (`HDMI`, `Fullscreen`, drag-drop, Panduan 2 Layar) ke `/admin` | `git reset --hard 1350ed9` |
| `restore-verified-v9` | `cde1aa2` | 2026-12-01 | Tambah parameter teks berjalan: aktifkan bar, kecepatan, durasi tayang, arah, ukuran, label kiri, & 4 tema warna | `git reset --hard cde1aa2` |
| `restore-verified-v10` | `a0018ca` | 2026-12-01 | Tambah 5 template tampilan TV Wall & upload custom frame overlay PNG/WebP/SVG/MOV/WebM (`Fill`/`Contain`/`Cover`, `Blend Screen`, & `Opasitas`) | `git reset --hard a0018ca` |
| `restore-verified-v11` | `53eeb8c` | 2026-12-01 | Tambah `by zainabie` pada `footerText` bawaan | `git reset --hard 53eeb8c` |
| `restore-verified-v12` | `242d3e0` | 2026-12-02 | Hardening kompatibilitas Smart TV LG webOS (`postcss-tv-compat.cjs`, `lightningcss` target Chrome 68, fallback `100vh`/absolut stage, & `browserslist`) | `git reset --hard 242d3e0` |
| `restore-verified-v13` | `f532460` | 2026-12-02 | Tambah pengaturan besar/kecil tampilan di layar (`displayScalePct` `70%–125%` + preset `85%/95%/100%/115%`) di `/admin` & `WallFrameShell` | `git reset --hard f532460` |
| `restore-verified-v14` | `f62bf7e` | 2026-12-02 | Upgrade ke Next.js Hybrid + Upstash Redis & Vercel Blob (`/api/wall-state/`, `/api/admin-auth/`, `/api/blob-token/`) untuk sinkronisasi lintas perangkat Laptop/HP -> Smart TV LG | `git reset --hard f62bf7e` |
| `restore-verified-v15` | `20bb473` | 2026-12-02 | Provision & hubungkan Vercel Blob store `diskominfo-tvwall-blob` (`sin1`) + state JSON cloud sync otomatis di Vercel | `git reset --hard 20bb473` |
| `restore-verified-v16` | `98610a8` | 2026-12-02 | Tambah private Blob store `diskominfo-tvwall-state` (`STATE_READ_WRITE_TOKEN` + `useCache: false`) agar read/write cloud sinkron instan tanpa delay CDN 60s | `git reset --hard 98610a8` |
