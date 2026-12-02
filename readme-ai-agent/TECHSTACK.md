# Tech Stack & Architectural Decisions (`TECHSTACK.md`)

## Stack Terpilih (Terkonfirmasi User)
- **Opsi 2: Next.js 15 App Router Hybrid (`/api/wall-state`, `/api/admin-auth`, `/api/blob-token`)** — mendukung sinkronisasi lintas perangkat (Laptop/HP `/admin` -> Smart TV LG `/`) via **Vercel Blob (`diskominfo-tvwall-blob` · `sin1`)** dan opsional **Upstash Redis REST**, dengan fallback lokal `.data/` untuk server LAN & `IndexedDB` + `BroadcastChannel` untuk 1 laptop HDMI.
- **UI & Ikon:** Tailwind CSS v4 + OKLCH tokens (`Cobalt Resmi` + `Midnight TV Wall`) + `lucide-react` eksklusif.
- **Pratinjau Format Lokal (Client-Side):**
  - Video & Gambar: HTML5 `<video>` & `<img>`
  - PDF: Native `<iframe src={blobUrl}>` + fallback tab penuh
  - Word (`.docx`): `mammoth` + sanitasi `dompurify`
  - Excel (`.xlsx`, `.xls`, `.csv`): `xlsx` (SheetJS)
  - PowerPoint (`.pptx`): `jszip` parser slide XML + gambar tertanam
  - Link URL: Zod (`http:`/`https:`) + `<iframe>` + tombol fallback jendela penuh (anti `X-Frame-Options` blank)
- **Sinkronisasi Dual-Window (`/` <-> `/wall`):** `IndexedDB` (`files` & `meta`) + `BroadcastChannel("diskominfo-tvwall-sync")` + `localStorage` mirror.

## `ADR`
- **ADR-001:** Memakai `output: 'export'` sesuai konfirmasi pemakaian 1 laptop HDMI ke TV, sambil tetap menyertakan `BroadcastChannel` + `IndexedDB` agar mode Extend Screen (2 jendela browser berbeda) langsung sinkron instan.
