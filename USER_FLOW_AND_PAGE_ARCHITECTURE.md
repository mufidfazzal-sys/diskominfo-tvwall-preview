# Alur Pengguna & Arsitektur Halaman (`USER_FLOW_AND_PAGE_ARCHITECTURE.md`)

## 1. Alur Operasional Operator & Monitor TV Landscape (Mermaid Flow)

```mermaid
flowchart TD
    A["Operator Buka Panel Kendali /"] --> B{"Pilih Sumber Pratinjau"}
    B -->|"Video MP4/WebM"| C["Upload Lokal / Pilih Playlist"]
    B -->|"Gambar JPG/PNG/WebP"| C
    B -->|"Office DOCX/XLSX/PPTX & PDF"| D["Proses PDF Native / Konversi Lokal Aman"]
    B -->|"Link URL Eksternal / OPD"| E["Cek Header Frame & Siapkan Embed / Fallback"]
    C --> F["Pilih Tema Bingkai & Posisi Rasio (Contain / Cover)"]
    D --> F
    E --> F
    F --> G["Dorong ke Layar TV Wall /wall (Sinkronisasi Real-Time)"]
    G --> H["TV Landscape 16:9 Tampilkan Frame Header Diskominfo + Logo Pemkot Surabaya"]
    E -->|"Situs Blokir X-Frame-Options"| I["Tampilkan Info + Tombol Buka Layar Penuh Kiosk"]
```

## 2. Arsitektur Rute & Anatomi Halaman

| Rute | Peran | Fungsi Inti |
|---|---|---|
| **`/`** | Ruang Kendali Operator (Laptop) | Upload/drag-and-drop berkas (Video, Gambar, PDF, DOCX, XLSX, PPTX) atau input Link URL; atur mode tampil (`Fit/Contain` vs `Fill/Cover`), aktifkan/sembunyikan header bingkai resmi Diskominfo, atur teks berjalan opsional, dan kontrol Play/Pause/Fullscreen TV Wall. |
| **`/wall`** | Layar TV Wall Landscape (`16:9`) | Layar penuh bersih untuk monitor/TV (`1920x1080` / 4K): bar header resmi **Logo Pemerintah Kota Surabaya** + **Dinas Komunikasi dan Informatika Kota Surabaya** + jam WIB real-time, area stage konten `16:9`, tombol auto-hide fullscreen (`F`), dan sinkronisasi instan dari Ruang Kendali. |
| **`/api/files` & `/api/stream`** | Penyimpanan & Sinkronisasi Lokal (Opsi Hybrid) | Endpoint upload berkas lokal aman, konversi pratinjau dokumen Office secara lokal (atau preview client-side), serta SSE push instan dari laptop operator ke layar TV Wall. |

## 3. Penamaan Copy Resmi (Zero Meta-Jargon)
- Header Bingkai: `Pemerintah Kota Surabaya` · `Dinas Komunikasi dan Informatika`
- Navigasi: `Layar TV Wall` | `Dukungan Berkas` | `Format Teknis` | `Mode Layar 16:9`
- Zero istilah internal (`Bento`, `Hallmark`, `Hero Section`, `CTA Block`).
