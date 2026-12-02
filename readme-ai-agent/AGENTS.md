# Project Brain State (`readme-ai-agent/AGENTS.md`)

- **Project:** Diskominfo Surabaya TV Wall & Multi-Format Media Preview
- **Stage:** Production Hybrid Build (`next start` / Vercel Serverless + Upstash Redis + Vercel Blob) — Unified `/admin` Cockpit + Auto-Sync TV Wall (`/`).
- **Routes:** `/` (TV Wall Full Screen + polling `/api/wall-state/` tiap 4 dtk), `/admin` (Panel Kendali, Upload Cloud Blob/Lokal, Skala 70%–125%, Password terverifikasi server), `/api/wall-state`, `/api/admin-auth`, `/api/blob-token`, `/wall`.
- **Last Milestone:** Upgrade dari Static Export ke Next.js Hybrid + Upstash Redis + Vercel Blob agar edit `/admin` dari Laptop/HP otomatis sinkron ke Smart TV LG / perangkat lain.