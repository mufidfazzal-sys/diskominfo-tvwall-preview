# Design Critique Scorecard (`DESIGN-CRITIQUE.md`)

## 1. Audit Statis `design-style-preview.html`
- `sloplint: clean. 0 FAIL, 0 REFLEX, 0 WARN across 1 file(s).`

## 2. Vision QA 7-Viewport + 1920x1080 TV Wall (`/` & `/wall/`)

| Before (Draft 1) | After (Perbaikan) | Why |
|---|---|---|
| Header frame miniatur di `/` (`1280x800`) membungkus pill nama berkas ke baris kedua | Menyembunyikan pill berkas saat `compact=true` & kunci `flex` 1 baris | Menjaga bingkai pratinjau `16:9` tetap sejajar 1 baris rapi seperti tampilan TV `1920x1080` |
| Teks panduan 2 layar di `/` sempat memakai kata santai `lu` | Diganti ke bahasa formal `Anda` | Guardrail copywriting instansi resmi Pemerintah Kota Surabaya |

- **Cek Overflow & Tombol 2 Baris (`360x800`, `390x844`, `412x915`, `844x390`, `768x1024`, `1280x800`, `1440x900`, `1920x1080`):** `overflow: false`, `leaked: []`, `wrapped: []`, `imgs: ok: true`.

## 3. Vision QA Halaman Admin Konten (`/admin/`, `/`, & `/wall/`)
- **Build Statis (`next build`):** Next.js `15.5.29`, `Exporting (2/2)` bersih untuk `/`, `/admin`, dan `/wall`.
- **Cek Overflow & Gambar (`home-1280`, `admin-1280`, `admin-360`, `admin-768`, `wall-1920`):** `overflow: false`, `leaked: []`, `wrapped: []`, `imgs: ok: true`.
- **Inspeksi Visual (`qa-admin-1280.png`, `qa-admin-360.png`, `qa-home-1280.png`, `qa-wall-1920.png`):** Layout grid 2 kolom di desktop (`1280x800`) dan 1 kolom di mobile (`360x800`) sejajar rapi tanpa tumpang tindih atau teks terpotong.

## 4. Vision QA Mode Default Full-Screen (`/`) + Motion Logo (`v3`)
- **Build Statis (`next build`):** Next.js `15.5.29`, static export bersih untuk `/`, `/panel`, `/admin`, dan `/wall`.
- **Verifikasi DOM & Motion (`/`):** `buttonsAndLinks: 0`, `overflow: false`, `imgsOk: true`, `logoAnim: "tvLogoEnter, tvLogoFloat"`, `auraAnim: "tvLogoAura"`, `sheenAnim: "tvLogoSheen"`.
- **Inspeksi Visual (`qa-home-v2.webp`, `qa-panel.webp`, `qa-admin-v2.webp`):** Rute `/` tampil 100% layar penuh bersih tanpa toolbar/kapsul kontrol dengan halo + motion logo aktif, sedangkan `/panel/` dan `/admin/` terhubung rapi.

## 5. Vision QA Upgrade `/admin`: Live Preview, Slide Show / Still, & 5 Efek Transisi (`v4`)
- **Build Statis (`next build`):** Next.js `15.5.29`, static export bersih (`/` `717 B`, `/admin` `7.83 kB`, `/panel` `4.84 kB`, `/wall` `717 B`).
- **Uji Interaktif & Visual (`qa-admin-v3-top.webp`, `qa-admin-v3-playlist.webp`, `qa-admin-v4.webp`):** Mode `Slide Show (15 dtk)` + `Zoom Sinematik` (`transAnim: "tvTransZoom"`) aktif bersamaan, tombol `Pratinjau` mengganti stage 16:9 instan, `overflow: false`, `imgsOk: true`.

## 6. Vision QA Penghapusan Nama File di Header TV Wall (`v5`)
- **Inspeksi Visual (`qa-home-no-filename.webp`):** Header TV Wall `/` bersih hanya menampilkan logo bermotion, nama instansi, dan jam WIB (`hasFilenamePill: false`, `buttonsAndLinks: 0`, `overflow: false`, `imgsOk: true`).

## 7. Vision QA Auto-Embed Link URL & YouTube (`v6`)
- **Uji Live Chrome (`qa-admin-youtube.webp`, `qa-home-youtube.webp`):** Input `https://www.youtube.com/watch?v=aqz-KE-bpKQ` otomatis berubah menjadi `https://www.youtube.com/embed/aqz-KE-bpKQ?autoplay=1&rel=0&modestbranding=1&playsinline=1&mute=1&loop=1&playlist=aqz-KE-bpKQ`, berlabel `YouTube Embed` di `/admin`, dan langsung autoplay layar penuh di `/`.

## 8. Vision QA Pengaturan Ukuran Header & Password Admin (`v7`)
- **Uji Lock `/admin` (`qa-admin-lock.webp`):** Halaman `/admin` terkunci sebelum hidrasi selesai (`hasFormControls: 0`), terbuka dengan password `"maszen"`, dilengkapi tombol `Kunci` dan ubah password (`4–24` karakter).
- **Uji Ukuran Header (`qa-home-large-ok.webp`, `qa-home-compact-ok.webp`):** `Besar` = `headerHeight: 101px` (`logo: 56px`), `Sedang` = `73px` (`40px`), `Kecil` = `48px` (`28px`), `overflow: false`.

## 9. Vision QA Penyatuan Ruang Kendali ke `/admin` (`v8`)
- **Build & Rute (`next build`):** Hanya `/`, `/admin`, `/wall` (`6/6` static pages; `/panel` terhapus bersih).
- **Inspeksi Visual (`qa-admin-unified.webp`):** Header `/admin` menampilkan `Kunci`, `Tab TV Wall`, & `Buka Jendela TV Wall (HDMI)`; pratinjau punya tombol `Fullscreen`, `Tes Transisi`, & `Panduan 2 Layar`, `links: ["/", "/"]`, `overflow: false`, `imgsOk: true`.

## 10. Vision QA Parameter Lengkap Teks Berjalan (`v9`)
- **Uji Live Chrome (`qa-admin-ticker.webp`, `qa-home-ticker.webp`):** Pengaturan `Kecepatan 10 dtk`, `Jalan ke Kanan` (`tvTickerScrollRight`), `Besar`, & tema `Kuning Emas Kontras Tinggi` (`gold-alert`) langsung tampil rapi di `/` dengan `overflow: false` dan `tickerDur: "10s"`.

## 11. Vision QA 5 Template & Custom Frame Overlay PNG/MOV (`v10`)
- **Uji Live Chrome (`qa-admin-templates.webp`, `qa-home-template-frame.webp`):** Template `Komando Siku` + upload frame PNG transparan (`frame-uji.png`) langsung melapisi `/` (`hasCustomOverlayImg: true`, `hasCornerBrackets: 2`, `overflow: false`).

## 12. Vision QA & Audit Kompatibilitas Smart TV LG webOS (`v12`)
- **Audit Output Build (`out/_next/static/css/0f617c9d50f47f61.css`):** `@layer: 0`, `oklch(: 0`, `100vh: 1`, `--tw-border-style:solid: 1`, `-webkit-hyphens: 0`; chunk app `/` bebas `??` dan `?.`.
- **Inspeksi Visual Chrome (`qa-tvwall-lg-home.webp`, `qa-admin-unlocked-fix.webp`):** `/` (`1350x689`, `headerH: 73`, `stageH: 616`, `scrollW: 1350`, `imgsOk: true`) dan `/admin/` (`wrappedBtns: []`, `hasSaveBtn: true`, `imgsOk: true`) tampil presisi tanpa overflow atau glitch.

## 13. Vision QA Pengaturan Besar / Kecil Tampilan Layar (`v13`)
- **Uji Interaktif Chrome (`qa-admin-scale85.webp`, `qa-home-scale85.webp`, `qa-home-scale115.webp`):** Klik preset `85% Kecil` mengecilkan seluruh stage TV Wall simetris di tengah (`data-tv-scale="85"`), sedangkan `115% Besar` memperbesar elemen tanpa memotong header atau media (`data-tv-scale="115"`, `1350x689`).

## 14. Verifikasi Sinkronisasi Lintas Perangkat & Keamanan API (`v14`)
- **Uji Keamanan & API (`127.0.0.1:3055`):** `GET /api/wall-state/` (`adminPin` kosong `True`, nol leak password), `POST /api/wall-state/` tanpa/salah PIN -> `401`, `POST /api/admin-auth/` salah -> `401` / benar `"maszen"` -> `200 ok: True`.
- **Simulasi Smart TV LG Terpisah (`qa-admin-cloud-sync.webp`, `qa-tvwall-cloud-sync85.webp`):** Edit `85% Kecil` di `/admin/`, lalu hapus `localStorage` & `IndexedDB` di `/` + reload -> `/` otomatis memuat `data-tv-scale="85"` dari server dalam `<2 detik`.

## 15. Verifikasi Produksi Live Vercel Blob (`v16`)
- **Infrastruktur Cloud Aktif:** `diskominfo-tvwall-blob` (public media, `sin1`) + `diskominfo-tvwall-state` (private state JSON `STATE_READ_WRITE_TOKEN`, `sin1`) terhubung ke `https://diskominfo-tvwall-preview.vercel.app`.
- **Uji Roundtrip Live Produksi (`https://diskominfo-tvwall-preview.vercel.app/api/wall-state/`):** `POST` ubah `displayScalePct: 90` -> `GET ?fresh=1` langsung cocok (`True`, `updatedAt: 1796197030052`), lalu pulihkan ke `100` (`True`, `storageMode: "vercel-blob"`, `blobConfigured: true`).
