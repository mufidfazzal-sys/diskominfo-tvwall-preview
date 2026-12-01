"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type {
  TickerSizePreset,
  TickerThemePreset,
  WallItem,
  WallSettings,
} from "@/lib/types";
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

const TICKER_THEME_MAP: Record<
  TickerThemePreset,
  { bar: string; label: string; text: string }
> = {
  dark: {
    bar: "border-[var(--stage-rule)] bg-[var(--stage-header)] text-[var(--stage-ink)]",
    label:
      "border-[var(--stage-rule)] bg-[var(--stage-surface)] text-[var(--stage-gold)]",
    text: "text-[var(--stage-ink)]",
  },
  "pemkot-blue": {
    bar: "border-[#1E3F73] bg-[#0B2246] text-white",
    label: "border-[#2B5292] bg-[#13356B] text-[#FACC15]",
    text: "text-white",
  },
  "gold-alert": {
    bar: "border-[#CA8A04] bg-[#FACC15] text-[#111827]",
    label: "border-[#A16207] bg-[#111827] text-[#FACC15]",
    text: "text-[#111827]",
  },
  "crimson-urgent": {
    bar: "border-[#7F1D1D] bg-[#991B1B] text-white",
    label: "border-[#7F1D1D] bg-[#450A0A] text-[#FDE047]",
    text: "text-white",
  },
};

const FULL_TICKER_SIZE: Record<TickerSizePreset, string> = {
  sm: "py-1.5 text-xs sm:text-sm",
  md: "py-2.5 text-sm sm:text-base",
  lg: "py-3.5 text-lg sm:text-xl",
};

const COMPACT_TICKER_SIZE: Record<TickerSizePreset, string> = {
  sm: "py-1 text-[11px]",
  md: "py-1.5 text-xs",
  lg: "py-2 text-sm",
};

export function WallFrameShell({
  activeItem,
  settings,
  compact = false,
  fullViewport = false,
  cleanDisplay = false,
  transitionKey,
}: WallFrameShellProps) {
  const ticker = settings.tickerText.trim();
  const isEnabled = settings.tickerEnabled !== false && ticker.length > 0;
  const [tickerVisible, setTickerVisible] = useState<boolean>(isEnabled);

  useEffect(() => {
    if (!isEnabled) {
      setTickerVisible(false);
      return;
    }
    setTickerVisible(true);

    const dur = settings.tickerDurationSec ?? 0;
    if (dur <= 0) return;

    const timer = window.setTimeout(() => {
      setTickerVisible(false);
    }, dur * 1000);
    return () => window.clearTimeout(timer);
  }, [isEnabled, ticker, settings.tickerDurationSec]);

  const theme =
    TICKER_THEME_MAP[settings.tickerTheme ?? "dark"] ?? TICKER_THEME_MAP.dark;
  const sizeCls =
    (compact ? COMPACT_TICKER_SIZE : FULL_TICKER_SIZE)[
      settings.tickerSize ?? "md"
    ] ?? FULL_TICKER_SIZE.md;
  const speedSec = settings.tickerSpeedSec ?? 28;
  const isStatic = speedSec <= 0;
  const trackCls =
    settings.tickerDirection === "right"
      ? "tv-ticker-track-right"
      : "tv-ticker-track";

  return (
    <div
      className={`flex flex-col overflow-hidden bg-[var(--stage-bg)] text-[var(--stage-ink)] ${
        fullViewport
          ? "h-dvh w-screen"
          : "aspect-video w-full rounded-2xl border border-[var(--stage-rule)] shadow-lg"
      }`}
    >
      {settings.showHeader && (
        <DiskominfoFrameHeader settings={settings} compact={compact} />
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

      {tickerVisible && (
        <div
          className={`flex items-stretch overflow-hidden border-t ${theme.bar}`}
        >
          {settings.tickerShowLabel !== false && (
            <div
              className={`flex shrink-0 items-center border-r px-3.5 font-bold ${theme.label} ${sizeCls}`}
            >
              {settings.tickerLabel || "Informasi Pemkot"}
            </div>
          )}
          <div className={`relative min-w-0 flex-1 overflow-hidden px-4 ${sizeCls}`}>
            {isStatic ? (
              <div className={`truncate text-center font-semibold ${theme.text}`}>
                {ticker}
              </div>
            ) : (
              <div
                style={{ "--tv-ticker-dur": `${speedSec}s` } as CSSProperties}
                className={`${trackCls} font-semibold ${theme.text}`}
              >
                <span className="pr-16">{ticker}</span>
                <span className="pr-16" aria-hidden="true">
                  {ticker}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
