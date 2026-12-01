"use client";

import { useEffect, useState } from "react";
import { useOrgLogo } from "@/hooks/useOrgLogo";
import type { WallItem, WallSettings } from "@/lib/types";
import { getKindLabel } from "@/lib/wallStore";

interface DiskominfoFrameHeaderProps {
  activeItem: WallItem | null;
  settings: WallSettings;
  compact?: boolean;
}

const PRESET_HEADER_CLASSES: Record<WallSettings["wallAccentPreset"], string> = {
  midnight: "bg-[var(--stage-header)] border-[var(--stage-rule)]",
  "pemkot-blue": "bg-[#0B2246] border-[#1E3F73]",
  emerald: "bg-[#0B241A] border-[#1A4D38]",
};

export function DiskominfoFrameHeader({
  activeItem,
  settings,
  compact = false,
}: DiskominfoFrameHeaderProps) {
  const [clockLabel, setClockLabel] = useState<string>("--:--:-- WIB");
  const [dateLabel, setDateLabel] = useState<string>(settings.orgSubtitle);
  const logoSrc = useOrgLogo(settings.hasCustomLogo);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const time = new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(now);
      const date = new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(now);
      setClockLabel(`${time} WIB`);
      setDateLabel(date);
    };

    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const headerPresetCls =
    PRESET_HEADER_CLASSES[settings.wallAccentPreset] ??
    PRESET_HEADER_CLASSES.midnight;

  return (
    <header
      className={`flex items-center justify-between gap-3 border-b text-[var(--stage-ink)] ${headerPresetCls} ${
        compact ? "px-4 py-2" : "px-6 py-3"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className={`tv-logo-stage shrink-0 ${compact ? "p-0.5" : "p-1"}`}>
          <span className="tv-logo-aura" aria-hidden="true" />
          <img
            src={logoSrc}
            alt={`Lambang ${settings.orgSubtitle}`}
            className={`tv-logo-emblem ${compact ? "h-8 w-8" : "h-10 w-10"} object-contain`}
          />
          <span className="tv-logo-sheen" aria-hidden="true" />
        </div>
        <div className="flex min-w-0 flex-col">
          <span
            className={`truncate font-bold leading-tight text-[var(--stage-ink)] ${
              compact ? "text-xs sm:text-sm" : "text-sm sm:text-base"
            }`}
          >
            {settings.orgTitle}
          </span>
          <span
            className={`truncate font-semibold text-[var(--stage-gold)] ${
              compact ? "text-[11px]" : "text-xs"
            }`}
          >
            {settings.orgSubtitle}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-4">
        {!compact && activeItem && (
          <div className="hidden items-center gap-2 rounded-full border border-[var(--stage-rule)] bg-[var(--stage-surface)] px-3 py-1 sm:flex">
            <span className="text-xs font-semibold text-[var(--stage-accent)]">
              {getKindLabel(activeItem.kind)}
            </span>
            <span className="max-w-[24ch] truncate text-xs text-[var(--stage-ink)]">
              {activeItem.name}
            </span>
          </div>
        )}

        {settings.showClock && (
          <div className="flex flex-col items-end text-right">
            <span
              className={`font-mono-num font-semibold leading-tight text-[var(--stage-ink)] ${
                compact ? "text-xs" : "text-sm"
              }`}
            >
              {clockLabel}
            </span>
            <span className="text-[11px] leading-tight text-[var(--stage-muted)]">
              {dateLabel}
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
