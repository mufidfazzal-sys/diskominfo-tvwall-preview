"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useCustomFrame } from "@/hooks/useCustomFrame";
import type {
  CustomFrameFit,
  TickerSizePreset,
  TickerThemePreset,
  WallItem,
  WallSettings,
  WallTemplatePreset,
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
  frameRevision?: number;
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

const FRAME_FIT_MAP: Record<CustomFrameFit, string> = {
  fill: "object-fill",
  contain: "object-contain",
  cover: "object-cover",
};

export function WallFrameShell({
  activeItem,
  settings,
  compact = false,
  fullViewport = false,
  cleanDisplay = false,
  transitionKey,
  frameRevision = 0,
}: WallFrameShellProps) {
  const ticker = settings.tickerText.trim();
  const isEnabled = settings.tickerEnabled !== false && ticker.length > 0;
  const [tickerVisible, setTickerVisible] = useState<boolean>(isEnabled);
  const customFrameSrc = useCustomFrame(
    Boolean(settings.hasCustomFrame),
    frameRevision,
    settings.customFrameUrl
  );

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

  const template: WallTemplatePreset =
    settings.wallTemplate ?? "official-frame";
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

  const frameFitCls =
    FRAME_FIT_MAP[settings.customFrameFit ?? "fill"] ?? "object-fill";
  const frameBlendCls =
    settings.customFrameBlend === "screen"
      ? "mix-blend-screen"
      : "mix-blend-normal";
  const frameOpacity = Math.min(
    1,
    Math.max(0.1, (settings.customFrameOpacity ?? 100) / 100)
  );

  const isOverlayHeader = template === "kiosk-overlay";
  const isStudioInset = template === "studio-inset";
  const isAuditoriumGold = template === "auditorium-gold";
  const isCommandCenter = template === "command-center";

  const scalePct = Math.min(
    125,
    Math.max(70, Math.round(settings.displayScalePct ?? 100))
  );
  const scaleRatio = scalePct / 100;
  const invSize = scaleRatio > 1 ? `${(100 / scaleRatio).toFixed(4)}%` : "100%";
  const frameScaleStyle: CSSProperties | undefined =
    scalePct === 100
      ? undefined
      : {
          position: "absolute",
          top: "50%",
          left: "50%",
          width: invSize,
          height: invSize,
          transform: `translate(-50%, -50%) scale(${scaleRatio})`,
          transformOrigin: "center center",
        };

  return (
    <div
      className={`overflow-hidden bg-[var(--stage-bg)] text-[var(--stage-ink)] ${
        fullViewport
          ? "tv-wall-viewport"
          : "relative aspect-video w-full rounded-2xl border border-[var(--stage-rule)] shadow-lg"
      }`}
    >
      <div
        data-tv-scale={scalePct}
        style={frameScaleStyle}
        className={`relative flex h-full w-full flex-col overflow-hidden bg-[var(--stage-bg)] text-[var(--stage-ink)] ${
          isAuditoriumGold
            ? "ring-2 ring-inset ring-[var(--stage-gold)]/70"
            : ""
        }`}
      >
      {settings.showHeader && (
        <div
          className={
            isOverlayHeader
              ? "tv-wall-overlay-header opacity-95 backdrop-blur-md"
              : "relative z-10 shrink-0"
          }
        >
          <DiskominfoFrameHeader
            settings={settings}
            compact={compact}
            logoRevision={frameRevision}
          />
        </div>
      )}

      <div
        className={`relative min-h-0 flex-1 overflow-hidden ${
          isStudioInset ? "bg-gradient-to-b from-[#0C1424] to-[#080C14]" : ""
        }`}
      >
        <div
          className={
            isStudioInset
              ? `absolute ${compact ? "inset-2.5" : "inset-4 sm:inset-6"} overflow-hidden rounded-xl border border-white/15 shadow-2xl`
              : isAuditoriumGold
                ? `absolute ${compact ? "inset-1.5" : "inset-3 sm:inset-4"} overflow-hidden rounded-lg border border-[var(--stage-gold)]/50`
                : "tv-wall-stage-abs"
          }
        >
          <MediaStageRenderer
            item={activeItem}
            settings={settings}
            compact={compact}
            cleanDisplay={cleanDisplay}
            transitionKey={transitionKey}
          />

          {isCommandCenter && (
            <div className="pointer-events-none absolute inset-2 z-10">
              <span className="absolute left-0 top-0 h-5 w-5 border-l-2 border-t-2 border-[var(--stage-gold)]" />
              <span className="absolute right-0 top-0 h-5 w-5 border-r-2 border-t-2 border-[var(--stage-gold)]" />
              <span className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-[var(--stage-accent)]" />
              <span className="absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-[var(--stage-accent)]" />
            </div>
          )}
        </div>
      </div>

      {tickerVisible && (
        <div
          className={`relative z-10 flex shrink-0 items-stretch overflow-hidden border-t ${theme.bar}`}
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
                <span className="inline-block pr-16">{ticker}</span>
                <span className="inline-block pr-16" aria-hidden="true">
                  {ticker}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Custom PNG / MOV / WebM Frame Overlay */}
      {settings.hasCustomFrame && customFrameSrc && (
        <div
          style={{ opacity: frameOpacity }}
          className={`pointer-events-none absolute top-0 right-0 bottom-0 left-0 z-20 overflow-hidden ${frameBlendCls}`}
          aria-hidden="true"
        >
          {settings.customFrameKind === "video" ? (
            <video
              key={customFrameSrc}
              src={customFrameSrc}
              autoPlay
              loop
              muted
              playsInline
              className={`h-full w-full ${frameFitCls}`}
            />
          ) : (
            <img
              src={customFrameSrc}
              alt=""
              className={`h-full w-full ${frameFitCls}`}
            />
          )}
        </div>
      )}
      </div>
    </div>
  );
}
