"use client";

import { useEffect, useState } from "react";
import { useOrgLogo } from "@/hooks/useOrgLogo";
import type { HeaderSizePreset, WallSettings } from "@/lib/types";

interface DiskominfoFrameHeaderProps {
  settings: WallSettings;
  compact?: boolean;
  logoRevision?: number;
}

const PRESET_HEADER_CLASSES: Record<WallSettings["wallAccentPreset"], string> = {
  midnight: "bg-[var(--stage-header)] border-[var(--stage-rule)]",
  "pemkot-blue": "bg-[#0B2246] border-[#1E3F73]",
  emerald: "bg-[#0B241A] border-[#1A4D38]",
};

interface HeaderSizeTokens {
  pad: string;
  logo: string;
  logoPx: number;
  stagePad: string;
  title: string;
  subtitle: string;
  clock: string;
  date: string;
}

const FULL_SIZE_MAP: Record<HeaderSizePreset, HeaderSizeTokens> = {
  compact: {
    pad: "px-5 py-1.5",
    logo: "h-7 w-7",
    logoPx: 28,
    stagePad: "p-0.5",
    title: "text-xs sm:text-sm",
    subtitle: "text-[11px]",
    clock: "text-xs",
    date: "text-[10px]",
  },
  normal: {
    pad: "px-6 py-3",
    logo: "h-10 w-10",
    logoPx: 40,
    stagePad: "p-1",
    title: "text-sm sm:text-base",
    subtitle: "text-xs",
    clock: "text-sm",
    date: "text-[11px]",
  },
  large: {
    pad: "px-8 py-4",
    logo: "h-14 w-14",
    logoPx: 56,
    stagePad: "p-1.5",
    title: "text-lg sm:text-xl",
    subtitle: "text-sm",
    clock: "text-base sm:text-lg",
    date: "text-xs",
  },
};

const COMPACT_SIZE_MAP: Record<HeaderSizePreset, HeaderSizeTokens> = {
  compact: {
    pad: "px-3 py-1",
    logo: "h-6 w-6",
    logoPx: 24,
    stagePad: "p-0.5",
    title: "text-[11px]",
    subtitle: "text-[10px]",
    clock: "text-[11px]",
    date: "text-[10px]",
  },
  normal: {
    pad: "px-4 py-2",
    logo: "h-8 w-8",
    logoPx: 32,
    stagePad: "p-0.5",
    title: "text-xs sm:text-sm",
    subtitle: "text-[11px]",
    clock: "text-xs",
    date: "text-[11px]",
  },
  large: {
    pad: "px-4 py-3",
    logo: "h-11 w-11",
    logoPx: 44,
    stagePad: "p-1",
    title: "text-sm sm:text-base",
    subtitle: "text-xs",
    clock: "text-sm",
    date: "text-[11px]",
  },
};

export function DiskominfoFrameHeader({
  settings,
  compact = false,
  logoRevision = 0,
}: DiskominfoFrameHeaderProps) {
  const [clockLabel, setClockLabel] = useState<string>("--:--:-- WIB");
  const [dateLabel, setDateLabel] = useState<string>(settings.orgSubtitle);
  const logoSrc = useOrgLogo(
    settings.hasCustomLogo,
    logoRevision,
    settings.customLogoUrl
  );

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      try {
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
      } catch {
        setClockLabel(`${now.toLocaleTimeString("en-GB", { hour12: false })} WIB`);
        setDateLabel(now.toDateString());
      }
    };

    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const headerPresetCls =
    PRESET_HEADER_CLASSES[settings.wallAccentPreset] ??
    PRESET_HEADER_CLASSES.midnight;
  const sizeKey: HeaderSizePreset = settings.headerSize ?? "normal";
  const sz = (compact ? COMPACT_SIZE_MAP : FULL_SIZE_MAP)[sizeKey] ?? FULL_SIZE_MAP.normal;

  return (
    <header
      className={`tv-header-row flex items-center justify-between border-b text-[var(--stage-ink)] ${headerPresetCls} ${sz.pad}`}
    >
      <div className="tv-header-row flex min-w-0 flex-1 items-center">
        <div className={`tv-logo-stage shrink-0 ${sz.stagePad}`}>
          <span className="tv-logo-aura" aria-hidden="true" />
          <img
            src={logoSrc}
            alt={`Lambang ${settings.orgSubtitle}`}
            width={sz.logoPx}
            height={sz.logoPx}
            className={`tv-logo-emblem ${sz.logo} object-contain`}
          />
          <span className="tv-logo-sheen" aria-hidden="true" />
        </div>
        <div className="flex min-w-0 flex-col">
          <span
            className={`truncate font-bold leading-tight text-[var(--stage-ink)] ${sz.title}`}
          >
            {settings.orgTitle}
          </span>
          <span
            className={`truncate font-semibold text-[var(--stage-gold)] ${sz.subtitle}`}
          >
            {settings.orgSubtitle}
          </span>
        </div>
      </div>

      {settings.showClock && (
        <div className="flex shrink-0 flex-col items-end text-right">
          <span
            className={`font-mono-num font-semibold leading-tight text-[var(--stage-ink)] ${sz.clock}`}
          >
            {clockLabel}
          </span>
          <span className={`${sz.date} leading-tight text-[var(--stage-muted)]`}>
            {dateLabel}
          </span>
        </div>
      )}
    </header>
  );
}
