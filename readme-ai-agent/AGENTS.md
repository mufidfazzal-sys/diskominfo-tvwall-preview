# Project Brain State (`readme-ai-agent/AGENTS.md`)

- **Project:** Diskominfo Surabaya TV Wall & Multi-Format Media Preview
- **Stage:** Production Hybrid Build (`next start` / Vercel Serverless + Vercel Blob `sin1` + opsional Upstash Redis) — Unified `/admin` Cockpit + Auto-Sync TV Wall (`/`).
- **Routes:** `/` (TV Wall Full Screen + polling `/api/wall-state/` tiap 4 dtk), `/admin` (Panel Kendali, Upload Cloud Blob/Lokal, Skala 70%–125%, Password terverifikasi server), `/api/wall-state`, `/api/admin-auth`, `/api/blob-token`, `/wall`.
- **Last Milestone:** Provision & hubungkan Vercel Blob store `diskominfo-tvwall-blob` (Singapura `sin1`) + fallback state JSON di Vercel Blob agar sinkronisasi lintas perangkat aktif otomatis tanpa setup eksternal.