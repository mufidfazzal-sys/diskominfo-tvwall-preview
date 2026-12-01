# Alur Pengguna & Arsitektur Halaman (`USER_FLOW_AND_PAGE_ARCHITECTURE.md`)

## 1. Alur Operasional Admin & TV Wall (Mermaid Flow)

```mermaid
flowchart TD
    A["Operator/Admin Buka /admin (Login Password)"] --> B{"Kelola Konten & Tampilan"}
    B -->|"Video / Gambar / PDF / Office"| C["Simpan Lokal IndexedDB"]
    B -->|"YouTube / Vimeo / Drive / Link URL"| D["Auto-Embed + Tab Penuh"]
    B -->|"Identitas, Logo, Ukuran Header, Still/Slide Show, Transisi"| E["Pratinjau 16:9 Langsung"]
    C --> F["Sinkron BroadcastChannel ke / dan /wall"]
    D --> F
    E --> F
    F --> G["Layar Utama / (Full-Screen TV Wall 16:9 + Motion Logo Tanpa Toolbar)"]
```

## 2. Arsitektur Rute

| Rute | Peran | Fungsi Inti |
|---|---|---|
| **`/`** (dan `/wall`) | Layar Utama TV Wall Full-Screen (`16:9`) | Tampilan layar penuh bersih tanpa toolbar/tombol tambahan, header resmi Diskominfo + motion logo 60fps + jam WIB + rotasi otomatis. |
| **`/admin`** | Panel Kendali & Editor Konten Terpadu | Terkunci password lokal, unggah/drag-drop media & URL/YouTube, pratinjau 16:9 + fullscreen, buka jendela HDMI TV Wall, ubah logo/instansi/ukuran header, mode `Still` vs `Slide Show`, & 5 efek transisi. |