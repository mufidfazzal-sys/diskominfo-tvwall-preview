# Security Policy & 7-Layer Hardening (`SECURITY.md`)

1. **Static Client-Side Boundary:** Aplikasi berjalan sebagai Static Export (`output: 'export'`). Seluruh unggahan media, dokumen Office, dan pengaturan `/admin` tersimpan lokal di perangkat (`IndexedDB` + `localStorage`), nol transmisi ke server pihak ketiga.
2. **Admin PIN Lokal (Honest Threat Model):** Fitur PIN pada `/admin` dirancang untuk mencegah staf umum mengubah identitas header/playlist secara tidak sengaja di laptop yang sama; karena aplikasi bersifat static client-side tanpa server otentikasi, PIN ini bukan pengganti otentikasi server jika suatu saat dipublikasikan ke jaringan multi-pengguna (wajib upgrade ke Next.js Hybrid + BaaS bila butuh kontrol akses server-side).
3. **DOCX & Upload Hygiene:** Output HTML `mammoth` disanitasi via `dompurify`; SVG dirender lewat `<img>`; URL divalidasi `http:`/`https:` dengan `zod` (menolak `javascript:`, `data:`, `file:`).
4. **CONSTRAINTS:** Zero `dangerouslySetInnerHTML` tanpa sanitasi; zero eval; zero leak rahasia.
