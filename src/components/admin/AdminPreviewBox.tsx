"use client";

import { useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Monitor,
  Play,
  Sparkles,
} from "lucide-react";
import { WallFrameShell } from "@/components/WallFrameShell";
import type { TransitionEffect, WallItem, WallSettings } from "@/lib/types";

const TRANSITION_LABELS: Record<TransitionEffect, string> = {
  none: "Instan",
  fade: "Fade Halus",
  slide: "Geser Horizontal",
  zoom: "Zoom Sinematik",
  reveal: "Reveal Lembut",
};

interface AdminPreviewBoxProps {
  items: WallItem[];
  previewItem: WallItem | null;
  liveActiveId: string;
  settings: WallSettings;
  transitionKey: number;
  frameRevision?: number;
  onSelectPreview: (id: string) => void;
  onReplayTransition: () => void;
  onPushToWall: (id: string) => void;
}

export function AdminPreviewBox({
  items,
  previewItem,
  liveActiveId,
  settings,
  transitionKey,
  frameRevision = 0,
  onSelectPreview,
  onReplayTransition,
  onPushToWall,
}: AdminPreviewBoxProps) {
  const previewWrapRef = useRef<HTMLDivElement>(null);
  const enabledItems = items.filter((it) => it.enabled !== false);
  const currentIdx = previewItem
    ? items.findIndex((it) => it.id === previewItem.id)
    : -1;

  const stepPreview = (dir: -1 | 1) => {
    if (items.length === 0) return;
    const base = currentIdx >= 0 ? currentIdx : 0;
    const nextIdx = (base + dir + items.length) % items.length;
    onSelectPreview(items[nextIdx].id);
  };

  const handlePreviewFullscreen = async () => {
    const el = previewWrapRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  const isLiveOnWall = previewItem?.id === liveActiveId;
  const effectiveSec =
    previewItem?.durationSec && previewItem.durationSec > 0
      ? previewItem.durationSec
      : settings.autoRotateSec || 15;

  return (
    <section className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-[var(--color-ink)]">
            Pratinjau Langsung Berkas & Layar TV
          </h2>
          <p className="font-mono-num mt-0.5 truncate text-xs text-[var(--color-muted)]">
            {settings.displayMode === "slideshow"
              ? `Slide Show (${effectiveSec} dtk) · Transisi: ${TRANSITION_LABELS[settings.transitionEffect ?? "fade"]} (${settings.transitionDurationMs || 500} ms) · ${enabledItems.length} item aktif`
              : `Mode Still (Diam 1 Konten) · Transisi: ${TRANSITION_LABELS[settings.transitionEffect ?? "fade"]}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={items.length <= 1}
            onClick={() => stepPreview(-1)}
            aria-label="Pratinjau konten sebelumnya"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)] transition-transform active:scale-[0.97] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={items.length <= 1}
            onClick={() => stepPreview(1)}
            aria-label="Pratinjau konten berikutnya"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)] transition-transform active:scale-[0.97] disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onReplayTransition}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] px-3.5 text-xs font-semibold text-[var(--color-ink)] transition-transform active:scale-[0.97] hover:bg-[var(--color-paper-3)]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            Tes Transisi
          </button>
          <button
            type="button"
            onClick={() => void handlePreviewFullscreen()}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] px-3.5 text-xs font-semibold text-[var(--color-ink)] transition-transform active:scale-[0.97] hover:bg-[var(--color-paper-3)]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Fullscreen
          </button>
          {previewItem && (
            <button
              type="button"
              onClick={() => onPushToWall(previewItem.id)}
              className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-semibold transition-transform active:scale-[0.97] ${
                isLiveOnWall
                  ? "border border-[var(--color-accent)] bg-[var(--color-accent-wash)] text-[var(--color-accent)]"
                  : "bg-[var(--color-accent)] text-[var(--color-accent-ink)]"
              }`}
            >
              {isLiveOnWall ? (
                <>
                  <Monitor className="h-3.5 w-3.5" />
                  Aktif di TV Wall
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Tayangkan ke TV
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div ref={previewWrapRef} className="mt-4 w-full">
        <WallFrameShell
          activeItem={previewItem}
          settings={settings}
          compact
          transitionKey={transitionKey}
          frameRevision={frameRevision}
        />
      </div>

      {previewItem && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-ink-2)]">
          <span className="truncate font-semibold">
            Sedang Dipratinjau: {previewItem.name}
          </span>
          <span className="font-mono-num text-[var(--color-muted)]">
            {currentIdx >= 0 ? `Item ${currentIdx + 1} dari ${items.length}` : ""}
          </span>
        </div>
      )}

      <div className="mt-3 rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] p-3 text-xs leading-relaxed text-[var(--color-ink-2)]">
        <strong className="text-[var(--color-ink)]">
          Panduan 2 Layar (Laptop + Monitor TV HDMI Extend):
        </strong>{" "}
        Klik <strong>Buka Jendela TV Wall (HDMI)</strong> di kanan atas, geser jendela ke layar TV landscape, lalu tekan <strong>F11</strong>. Semua unggahan dan perubahan di halaman ini langsung sinkron ke layar utama (/).
      </div>
    </section>
  );
}
