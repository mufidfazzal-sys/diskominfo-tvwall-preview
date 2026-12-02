# Project Brain State (`readme-ai-agent/AGENTS.md`)

- **Project:** Diskominfo Surabaya TV Wall & Multi-Format Media Preview
- **Stage:** Production Static Build (`output: 'export'`) — Unified `/admin` Cockpit + Full-Screen TV Wall (`/`).
- **Routes:** `/` (TV Wall Full Screen tanpa toolbar), `/admin` (1 halaman terpadu: Panel Kendali, Upload/URL, Pratinjau 16:9, Mode Still/Slide Show, Transisi, Ukuran Header, & Password `"maszen"`), `/wall` (Alias TV Wall Full Screen).
- **Last Milestone:** Hardening CSS & JS kompatibilitas Smart TV LG webOS (`postcss-tv-compat.cjs` unwrap `@layer` + `lightningcss` target Chromium 68, fallback `100vh`/`top-right-bottom-left`/margin header, & `transpilePackages`).