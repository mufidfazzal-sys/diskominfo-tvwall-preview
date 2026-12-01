# Alur Pengguna & Arsitektur Halaman (`USER_FLOW_AND_PAGE_ARCHITECTURE.md`)

## 1. Alur Operasional Operator, Admin, & TV Wall (Mermaid Flow)

```mermaid
flowchart TD
    A["Operator Buka Ruang Kendali /"] --> B{"Pilih Sumber Pratinjau"}
    B -->|"Video / Gambar / PDF / Office"| C["Simpan Lokal IndexedDB"]
    B -->|"Link URL"| D["Validasi URL + Fallback Tab Penuh"]
    C --> E["Sinkron BroadcastChannel ke /wall"]
    D --> E
    F["Admin Buka /admin"] --> G["Ubah Nama Instansi, Logo Header, Teks Halaman, Urutan Playlist & PIN"]
    G --> E
    E --> H["Layar TV Wall /wall (16:9 Landscape + Header Diskominfo)"]
```

## 2. Arsitektur Rute

| Rute | Peran | Fungsi Inti |
|---|---|---|
| **`/`** | Ruang Kendali Operator | Unggah Video/Gambar/PDF/DOCX/XLSX/PPTX, tambah Link URL, atur rasio & ticker, dorong ke `/wall`. |
| **`/admin`** | Admin Konten & Pengaturan | Ubah nama instansi, sub-judul, upload logo kustom/reset default, ubah judul & footer web, atur urutan/visibilitas playlist, rotasi otomatis TV, & PIN admin lokal. |
| **`/wall`** | Layar TV Wall Landscape (`16:9`) | Bingkai resmi Diskominfo + Logo + Jam WIB + Ticker opsional + rotasi otomatis & auto-hide control. |
