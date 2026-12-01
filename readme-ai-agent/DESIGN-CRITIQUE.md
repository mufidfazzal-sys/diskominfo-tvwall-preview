# Design Critique Scorecard (`DESIGN-CRITIQUE.md`)

## 1. Audit Statis `design-style-preview.html`
- `sloplint: clean. 0 FAIL, 0 REFLEX, 0 WARN across 1 file(s).`

## 2. Vision QA 7-Viewport + 1920x1080 TV Wall (`/` & `/wall/`)

| Before (Draft 1) | After (Perbaikan) | Why |
|---|---|---|
| Header frame miniatur di `/` (`1280x800`) membungkus pill nama berkas ke baris kedua | Menyembunyikan pill berkas saat `compact=true` & kunci `flex` 1 baris | Menjaga bingkai pratinjau `16:9` tetap sejajar 1 baris rapi seperti tampilan TV `1920x1080` |
| Teks panduan 2 layar di `/` sempat memakai kata santai `lu` | Diganti ke bahasa formal `Anda` | Guardrail copywriting instansi resmi Pemerintah Kota Surabaya |

- **Cek Overflow & Tombol 2 Baris (`360x800`, `390x844`, `412x915`, `844x390`, `768x1024`, `1280x800`, `1440x900`, `1920x1080`):** `overflow: false`, `leaked: []`, `wrapped: []`, `imgs: ok: true`.
