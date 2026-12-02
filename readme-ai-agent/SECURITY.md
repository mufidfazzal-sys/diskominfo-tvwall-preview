# Security Policy & 7-Layer Hardening (`SECURITY.md`)

1. **Server-Side Auth & Secret Boundary:** `UPSTASH_REDIS_REST_*`, `BLOB_READ_WRITE_TOKEN`, dan `ADMIN_PASSWORD` berada strictly di `src/lib/server/*` (`import "server-only"`), nol prefix `NEXT_PUBLIC_`. Password admin diverifikasi konstan-waktu (`crypto.timingSafeEqual` SHA-256) pada `/api/admin-auth/`, `POST /api/wall-state/`, dan `POST /api/blob-token/`.
2. **Sanitasi Public GET:** `GET /api/wall-state/` selalu menghapus `adminPin` (`""`) sebelum dikirim ke publik/Smart TV (`sanitizePublicWallState`).
3. **Upload & Input Hygiene:** Seluruh payload `WallState` divalidasi strict via Zod (`WallStateSchema`); URL wajib `http:`/`https:`/`/`; `@vercel/blob/client` dibatasi `allowedContentTypes` (gambar/video/PDF/Office) + maks `100 MB`; output `mammoth` disanitasi via `dompurify`.
4. **CONSTRAINTS:** Zero `dangerouslySetInnerHTML` tanpa sanitasi; zero `eval`; zero leak rahasia atau password admin di response publik.
