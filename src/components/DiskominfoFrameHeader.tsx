"use client";

import { useEffect, useState } from "react";
import type { WallItem } from "@/lib/types";
import { getKindLabel } from "@/lib/wallStore";

interface DiskominfoFrameHeaderProps {
  activeItem: WallItem | null;
  showClock: boolean;
  compact?: boolean;
}

export function DiskominfoFrameHeader({
  activeItem,
  showClock,
  compact = false,
}: DiskominfoFrameHeaderProps) {
  const [clockLabel, setClockLabel] = useState<string>("--:--:-- WIB");
  const [dateLabel, setDateLabel] = useState<string>("Pemerintah Kota Surabaya");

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

  return (
    <header
      className={`flex items-center justify-between gap-3 border-b border-[var(--stage-rule)] bg-[var(--stage-header)] text-[var(--stage-ink)] ${
        compact ? "px-4 py-2" : "px-6 py-3"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <img
          src="/assets/logo-pemkot-surabaya.svg"
          alt="Lambang Pemerintah Kota Surabaya"
          className={`${compact ? "h-8 w-8" : "h-10 w-10"} shrink-0 object-contain`}
        />
        <div className="flex min-w-0 flex-col">
          <span
            className={`truncate font-bold leading-tight text-[var(--stage-ink)] ${
              compact ? "text-xs sm:text-sm" : "text-sm sm:text-base"
            }`}
          >
            Dinas Komunikasi dan Informatika Kota Surabaya
          </span>
          <span
            className={`truncate font-semibold text-[var(--stage-gold)] ${
              compact ? "text-[11px]" : "text-xs"
            }`}
          >
            Pemerintah Kota Surabaya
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

        {showClock && (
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
