"use client";

import type {
  TickerDirection,
  TickerSizePreset,
  TickerThemePreset,
  WallSettings,
} from "@/lib/types";

interface AdminTickerSettingsProps {
  settings: WallSettings;
  onUpdate: (patch: Partial<WallSettings>) => void;
}

export function AdminTickerSettings({
  settings,
  onUpdate,
}: AdminTickerSettingsProps) {
  return (
    <section className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[var(--color-ink)]">
            Teks Berjalan Bawah (Running Text)
          </h2>
          <p className="mt-0.5 text-xs text-[var(--color-muted)]">
            Atur isi pesan, kecepatan jalan, durasi tayang, arah, ukuran huruf, dan warna bar.
          </p>
        </div>
        <label className="flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] px-3.5 text-xs font-semibold text-[var(--color-ink)]">
          <input
            type="checkbox"
            checked={settings.tickerEnabled !== false}
            onChange={(e) => onUpdate({ tickerEnabled: e.target.checked })}
            className="h-4 w-4 accent-[var(--color-accent)]"
          />
          <span>Aktifkan Bar</span>
        </label>
      </div>

      <div className="mt-4 space-y-3">
        <div>
          <label
            htmlFor="ticker-text-input"
            className="block text-xs font-semibold text-[var(--color-ink-2)]"
          >
            Isi Teks Berjalan
          </label>
          <textarea
            id="ticker-text-input"
            rows={2}
            value={settings.tickerText}
            onChange={(e) => onUpdate({ tickerText: e.target.value })}
            placeholder="Contoh: Selamat Datang di Dinas Komunikasi dan Informatika Kota Surabaya — Layanan Informasi Publik Terpadu"
            className="mt-1 w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] p-3 text-sm text-[var(--color-ink)]"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="ticker-label-input"
              className="block text-xs font-semibold text-[var(--color-ink-2)]"
            >
              Label Kotak Kiri
            </label>
            <input
              id="ticker-label-input"
              type="text"
              value={settings.tickerLabel}
              onChange={(e) => onUpdate({ tickerLabel: e.target.value })}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)]"
            />
          </div>

          <label className="flex min-h-[44px] cursor-pointer items-center justify-between self-end rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-xs font-semibold text-[var(--color-ink)]">
            <span>Tampilkan Label Kiri</span>
            <input
              type="checkbox"
              checked={settings.tickerShowLabel !== false}
              onChange={(e) => onUpdate({ tickerShowLabel: e.target.checked })}
              className="h-4 w-4 accent-[var(--color-accent)]"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="ticker-speed-select"
              className="block text-xs font-semibold text-[var(--color-ink-2)]"
            >
              Kecepatan Jalan (Speed)
            </label>
            <select
              id="ticker-speed-select"
              value={settings.tickerSpeedSec ?? 28}
              onChange={(e) =>
                onUpdate({ tickerSpeedSec: Number(e.target.value) })
              }
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-medium text-[var(--color-ink)]"
            >
              <option value={10}>Sangat Cepat (10 dtk/putaran)</option>
              <option value={18}>Cepat (18 dtk/putaran)</option>
              <option value={28}>Normal (28 dtk/putaran)</option>
              <option value={42}>Lambat (42 dtk/putaran)</option>
              <option value={60}>Sangat Lambat (60 dtk/putaran)</option>
              <option value={0}>Diam (Teks Statis)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="ticker-duration-select"
              className="block text-xs font-semibold text-[var(--color-ink-2)]"
            >
              Durasi Tayang Bar
            </label>
            <select
              id="ticker-duration-select"
              value={settings.tickerDurationSec ?? 0}
              onChange={(e) =>
                onUpdate({ tickerDurationSec: Number(e.target.value) })
              }
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-medium text-[var(--color-ink)]"
            >
              <option value={0}>Tayang Terus (Tanpa Batas)</option>
              <option value={15}>15 Detik lalu sembunyi</option>
              <option value={30}>30 Detik lalu sembunyi</option>
              <option value={60}>1 Menit lalu sembunyi</option>
              <option value={120}>2 Menit lalu sembunyi</option>
              <option value={300}>5 Menit lalu sembunyi</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="ticker-direction-select"
              className="block text-xs font-semibold text-[var(--color-ink-2)]"
            >
              Arah Gerak Teks
            </label>
            <select
              id="ticker-direction-select"
              value={settings.tickerDirection ?? "left"}
              onChange={(e) =>
                onUpdate({
                  tickerDirection: e.target.value as TickerDirection,
                })
              }
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-medium text-[var(--color-ink)]"
            >
              <option value="left">Jalan ke Kiri</option>
              <option value="right">Jalan ke Kanan</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="ticker-size-select"
              className="block text-xs font-semibold text-[var(--color-ink-2)]"
            >
              Ukuran Teks Berjalan
            </label>
            <select
              id="ticker-size-select"
              value={settings.tickerSize ?? "md"}
              onChange={(e) =>
                onUpdate({ tickerSize: e.target.value as TickerSizePreset })
              }
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-medium text-[var(--color-ink)]"
            >
              <option value="sm">Kecil</option>
              <option value="md">Sedang (Standar)</option>
              <option value="lg">Besar (Auditorium)</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="ticker-theme-select"
            className="block text-xs font-semibold text-[var(--color-ink-2)]"
          >
            Warna Bar Teks Berjalan
          </label>
          <select
            id="ticker-theme-select"
            value={settings.tickerTheme ?? "dark"}
            onChange={(e) =>
              onUpdate({ tickerTheme: e.target.value as TickerThemePreset })
            }
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-medium text-[var(--color-ink)]"
          >
            <option value="dark">Midnight Gelap + Emas</option>
            <option value="pemkot-blue">Biru Pemkot Resmi</option>
            <option value="gold-alert">Kuning Emas Kontras Tinggi</option>
            <option value="crimson-urgent">Merah Pengumuman Penting</option>
          </select>
        </div>
      </div>
    </section>
  );
}
