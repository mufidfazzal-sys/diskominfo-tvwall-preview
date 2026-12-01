# Security Policy & 7-Layer Hardening (`SECURITY.md`)

1. **Secrets & Server Isolation:** Modul akses file lokal dan konversi dokumen wajib memakai `import "server-only"`, nol rahasia di `NEXT_PUBLIC_*`.
2. **Upload Validation (MIME + Size Cap):** Validasi tipe ekstensi & magic bytes (`mp4, webm, mov, png, jpg, jpeg, webp, svg, pdf, docx, xlsx, pptx`) dengan Zod + batas ukuran upload terukur; SVG disanitasi atau dirender via `<img>` (bukan inline `<svg>` mentah) untuk mencegah XSS.
3. **DOCX / HTML Preview Sanitization:** Output HTML dari `mammoth` wajib disanitasi ketat (DOMPurify) — nol `dangerouslySetInnerHTML` mentah.
4. **SSRF & URL Validation:** Link URL yang dimasukkan untuk pratinjau divalidasi protokolnya (`http:` / `https:` saja; blokir `javascript:`, `file:`, `data:`) dengan Zod.
5. **Security Headers:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, CSP ketat tanpa `unsafe-eval`.
6. **CONSTRAINTS:** Dilarang memanggil layanan konverter dokumen cloud eksternal agar dokumen internal Pemkot tetap berada di jaringan lokal.
