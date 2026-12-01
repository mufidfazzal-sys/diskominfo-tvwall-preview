# Tech Stack & Architectural Decisions (`TECHSTACK.md`)

## 1. Perbandingan 4 Opsi Tech Stack

| Opsi Stack | Kasus Terbaik | Kelebihan untuk TV Wall & Preview | Kekurangan / Catatan |
|---|---|---|---|
| **Opsi 1: Next.js 15 App Router (Static Export `output: 'export'`)** | Pratinjau file lokal di browser yang sama (tanpa upload antar-perangkat LAN) | Zero server runtime, langsung buka file lokal via Blob/ObjectURL + `mammoth`/`xlsx`/PDF.js | Tidak bisa sinkronisasi file dari laptop ke TV berbeda via jaringan LAN tanpa backend |
| **Opsi 2: Next.js 15 App Router (Fullstack Hybrid — Rekomendasi #1)** | Kontrol dari laptop ke monitor/TV berbeda di LAN + upload berkas + pratinjau Office & URL | Mendukung upload lokal, streaming file ke `/wall`, SSE real-time push, dan konversi Office di server lokal | Membutuhkan `node` berjalan di laptop/server lokal (port `3000`) |
| **Opsi 3: Astro 5 + React Islands** | Portal informasi publik / dokumentasi statis | LCP super cepat | Kurang pas untuk aplikasi kendali media dinamis & SSE multi-layar |
| **Opsi 4: React (Vite SPA) + Tailwind CSS** | Tool pratinjau client-side tunggal tanpa API server | Build lokal cepat (< 1 detik) | Tetap butuh server Node terpisah kalau mau sinkronisasi antar-perangkat |

## 2. Architectural Decision Records (`ADR`)
- **ADR-001 (Recommended Hybrid Next.js 15):** Memilih Next.js 15 Fullstack Hybrid agar operator di laptop dapat mengirim Video/Gambar/Office/URL langsung ke layar TV Wall (`/wall`) di jaringan LAN Diskominfo via SSE tanpa ketergantungan cloud pihak ketiga.
- **ADR-002 (Local-First Office Rendering):** Dokumen `.docx` dan `.xlsx` diproses secara lokal (`mammoth`, `xlsx`, PDF native browser) sehingga berkas internal Pemkot tidak pernah dikirim ke server Google Docs / Microsoft Viewer eksternal.
- **ADR-003 (Single Icon & Styling Standard):** Tailwind CSS + OKLCH tokens + `shadcn/ui` primitives + `lucide-react` eksklusif.

## 3. `CONSTRAINTS`
- Zero `dangerouslySetInnerHTML` tanpa sanitasi DOMPurify untuk pratinjau DOCX.
- Zero `@ts-ignore` / `eslint-disable` untuk membungkam error build.
- Wajib `overflow-x: clip` pada `html, body` dan lulus 58 gate `sloplint`.
