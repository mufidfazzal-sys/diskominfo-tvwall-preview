# Bug & Fix Ledger (`BUG-AND-FIX.md`)

| Tanggal | Temuan | Akar Masalah | Perbaikan |
|---|---|---|---|
| 2026-12-01 | `sloplint.mjs` mendeteksi 43 FAIL, 26 REFLEX, 6 WARN pada draft awal `design-style-preview.html` | Raw spacing di luar skala 4px, literal `oklch()` di luar `:root`, eyebrow di atas heading, dash/multi-dot di copy, 4 font family | Refactor token OKLCH ke `:root`, kunci spacing `--space-*`, hapus eyebrow, pangkas ke 3 font family, tambah `:disabled` & `::selection` -> hasil **0 FAIL, 0 REFLEX, 0 WARN**. |
