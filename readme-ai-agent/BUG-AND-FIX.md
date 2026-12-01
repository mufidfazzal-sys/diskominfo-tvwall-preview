# Bug & Fix Ledger (`BUG-AND-FIX.md`)

| Tanggal | Temuan | Akar Masalah | Perbaikan |
|---|---|---|---|
| 2026-12-01 | `sloplint.mjs` mendeteksi 43 FAIL, 26 REFLEX, 6 WARN pada draft awal `design-style-preview.html` | Raw spacing di luar skala 4px, literal `oklch()` di luar `:root`, eyebrow di atas heading, dash/multi-dot di copy, 4 font family | Refactor token OKLCH ke `:root`, kunci spacing `--space-*`, hapus eyebrow, pangkas ke 3 font family, tambah `:disabled` & `::selection` -> **0 FAIL, 0 REFLEX, 0 WARN**. |
| 2026-12-01 | Vision QA `1280x800`: pill file aktif di header miniatur TV Wall turun ke baris ke-2 dan teks panduan memakai `lu` | `flex-wrap` pada `DiskominfoFrameHeader` saat lebar kontainer `~650px` | Sembunyikan pill nama berkas saat `compact=true` + gunakan `Anda` pada copy UI publik. |

| 2026-12-01 | Animasi logo TV Wall terbaca `animationName: none` pada Windows Chrome saat `prefers-reduced-motion: reduce` aktif di OS | Blok `@media (prefers-reduced-motion: reduce)` di `globals.css` menonaktifkan `.tv-logo-*` | Kecualikan `.tv-logo-emblem`, `.tv-logo-aura`, `.tv-logo-sheen` agar motion logo tetap jalan di monitor signage Windows. |
| 2026-12-01 | Perubahan cepat 2 kontrol sekaligus di `/admin` (`Slide Show` lalu `Efek Transisi`) saling menimpa akibat closure `state` | `handleChangeDisplaySettings` membaca `state` dari closure render sebelumnya | Gunakan `stateRef.current` yang diperbarui sinkron di `commitAndNotify` agar update beruntun selalu tergabung utuh. |
| 2026-12-01 | Pengaturan ukuran header (`large`) dari `/admin` tidak mengubah ukuran `<header>` di `/` walau `IndexedDB` & `localStorage` sudah `"large"` | `getInitialWallState()` membaca `localStorage` saat hidrasi awal sehingga React 19 mempertahankan atribut SSR `px-6 py-3` akibat hydration mismatch | Buat `getInitialWallState()` deterministik untuk SSR dan pindahkan pembacaan `getLocalMirrorState()` + `loadWallState()` ke dalam `useEffect` pasca-mount. |
