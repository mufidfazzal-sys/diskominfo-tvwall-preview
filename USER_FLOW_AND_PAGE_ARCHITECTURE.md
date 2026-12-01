# Alur Pengguna & Arsitektur Halaman (`USER_FLOW_AND_PAGE_ARCHITECTURE.md`)

## 1. Alur Operasional Operator, Admin, & TV Wall (Mermaid Flow)

```mermaid
flowchart TD
    A["Operator Buka Ruang Kendali /panel"] --> B{"Pilih Sumber Pratinjau"}
    B -->|"Video / Gambar / PDF / Office"| C["Simpan Lokal IndexedDB"]
    B -->|"Link URL"| D["Validasi URL + Fallback Tab Penuh"]
    C --> E["Sinkron BroadcastChannel ke / dan /wall"]
    D --> E
    F["Admin Buka /admin"] --> G["Ubah Nama Instansi, Logo Header, Teks Halaman, Urutan Playlist & PIN"]
    G --> E
    E --> H["Tampilan Utama / (Full-Screen TV Wall 16:9 + Motion Logo Tanpa Toolbar)"]
```

## 2. Arsitektur Rute

| Rute | Peran | Fungsi Inti |
|---|---|---|
| **`/`** (dan `/wall`) | Layar Utama TV Wall Full-Screen (`16:9`) | Tampilan layar penuh bersih tanpa toolbar/tombol tambahan, header resmi Diskominfo + motion logo 60fps + jam WIB + rotasi otomatis. |
| **`/panel`** | Ruang Kendali Operator | Unggah Video/Gambar/PDF/DOCX/XLSX/PPTX, tambah Link URL, atur rasio & ticker, pratinjau langsung, & dorong ke `/`. |
| **`/admin`** | Admin Konten & Pengaturan | Ubah nama instansi, sub-judul, upload logo kustom/reset default, ubah judul & footer web, atur urutan/visibilitas playlist, rotasi otomatis TV, & PIN admin lokal. |