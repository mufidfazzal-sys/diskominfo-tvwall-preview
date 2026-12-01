# Tech Stack & Architectural Decisions (`TECHSTACK.md`)

## Stack Terpilih (Terkonfirmasi User)
- **Opsi 1: Next.js 15 App Router Static Export (`output: 'export'`)** — dioptimalkan untuk penggunaan 1 laptop (extend HDMI / duplicate ke TV Landscape) tanpa perlu menjalankan server backend terpisah.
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
