"use client";

import type { WallItem, WallSettings } from "@/lib/types";
import { DiskominfoFrameHeader } from "./DiskominfoFrameHeader";
import { MediaStageRenderer } from "./MediaStageRenderer";

interface WallFrameShellProps {
  activeItem: WallItem | null;
  settings: WallSettings;
  compact?: boolean;
  fullViewport?: boolean;
  cleanDisplay?: boolean;
  transitionKey?: string | number;
}

export function WallFrameShell({
  activeItem,
  settings,
  compact = false,
  fullViewport = false,
  cleanDisplay = false,
  transitionKey,
}: WallFrameShellProps) {
  const ticker = settings.tickerText.trim();

  return (
    <div
      className={`flex flex-col overflow-hidden bg-[var(--stage-bg)] text-[var(--stage-ink)] ${
        fullViewport
          ? "h-dvh w-screen"
          : "aspect-video w-full rounded-2xl border border-[var(--stage-rule)] shadow-lg"
      }`}
    >
      {settings.showHeader && (
        <DiskominfoFrameHeader
          activeItem={activeItem}
          settings={settings}
          compact={compact}
        />
      )}

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <MediaStageRenderer
          item={activeItem}
          settings={settings}
          compact={compact}
          cleanDisplay={cleanDisplay}
          transitionKey={transitionKey}
        />
      </div>

      {ticker.length > 0 && (
        <div
          className={`flex items-center overflow-hidden border-t border-[var(--stage-rule)] bg-[var(--stage-header)] text-[var(--stage-ink)] ${
            compact ? "py-1.5 text-xs" : "py-2.5 text-sm sm:text-base"
          }`}
        >
          <div className="shrink-0 border-r border-[var(--stage-rule)] bg-[var(--stage-surface)] px-3 py-0.5 font-semibold text-[var(--stage-gold)]">
            {settings.tickerLabel || "Informasi Pemkot"}
          </div>
          <div className="relative min-w-0 flex-1 overflow-hidden px-4">
            <div className="tv-ticker-track gap-12 font-medium text-[var(--stage-ink)]">
              <span>{ticker}</span>
              <span aria-hidden="true">{ticker}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
