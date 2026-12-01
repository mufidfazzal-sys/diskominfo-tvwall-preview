"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Maximize2, Minimize2, Scaling, Settings } from "lucide-react";
import { WallFrameShell } from "@/components/WallFrameShell";
import type { WallState } from "@/lib/types";
import {
  getInitialWallState,
  loadWallState,
  persistAndBroadcastState,
  subscribeWallUpdates,
  updateSettingsPatch,
} from "@/lib/wallStore";

export default function TvWallDisplayPage() {
  const [state, setState] = useState<WallState>(() => getInitialWallState());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [controlsVisible, setControlsVisible] = useState<boolean>(true);

  useEffect(() => {
    const syncNow = () => {
      void loadWallState().then((loaded) => setState(loaded));
    };
    syncNow();
    return subscribeWallUpdates(syncNow);
  }, []);

  const enabledItems = useMemo(
    () => state.items.filter((it) => it.enabled !== false),
    [state.items]
  );

  useEffect(() => {
    const sec = state.settings.autoRotateSec;
    if (!sec || sec <= 0 || enabledItems.length <= 1) return;

    const timer = window.setInterval(() => {
      setState((prev) => {
        const list = prev.items.filter((it) => it.enabled !== false);
        if (list.length <= 1) return prev;
        const currIdx = list.findIndex((it) => it.id === prev.activeId);
        const nextIdx = currIdx >= 0 ? (currIdx + 1) % list.length : 0;
        return { ...prev, activeId: list[nextIdx].id };
      });
    }, sec * 1000);

    return () => window.clearInterval(timer);
  }, [state.settings.autoRotateSec, enabledItems.length]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    let hideTimer: number | undefined;
    const reveal = () => {
      setControlsVisible(true);
      if (hideTimer) window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setControlsVisible(false), 3200);
    };

    reveal();
    window.addEventListener("mousemove", reveal);
    window.addEventListener("touchstart", reveal);
    return () => {
      if (hideTimer) window.clearTimeout(hideTimer);
      window.removeEventListener("mousemove", reveal);
      window.removeEventListener("touchstart", reveal);
    };
  }, []);

  const activeItem = useMemo(
    () =>
      enabledItems.find((it) => it.id === state.activeId) ??
      enabledItems[0] ??
      null,
    [enabledItems, state.activeId]
  );

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  const toggleFit = async () => {
    const nextFit = state.settings.fitMode === "contain" ? "cover" : "contain";
    const next = updateSettingsPatch(state, { fitMode: nextFit });
    setState(next);
    await persistAndBroadcastState(next);
  };

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[var(--stage-bg)]">
      <WallFrameShell
        activeItem={activeItem}
        settings={state.settings}
        fullViewport
      />

      {/* Auto-Hide Floating TV Control Capsule */}
      <div
        className={`fixed bottom-5 right-5 z-50 flex flex-wrap items-center gap-2 rounded-full border border-[var(--stage-rule)] bg-[var(--stage-header)]/95 p-1.5 shadow-xl backdrop-blur-md transition-opacity duration-200 ${
          controlsVisible ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold text-[var(--stage-ink)] hover:bg-[var(--stage-surface)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Panel Kendali
        </Link>
        <Link
          href="/admin"
          className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold text-[var(--stage-ink)] hover:bg-[var(--stage-surface)]"
        >
          <Settings className="h-3.5 w-3.5" />
          Admin
        </Link>
        <button
          type="button"
          onClick={() => void toggleFit()}
          className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold text-[var(--stage-ink)] hover:bg-[var(--stage-surface)]"
        >
          <Scaling className="h-3.5 w-3.5" />
          {state.settings.fitMode === "contain" ? "Pas Utuh" : "Isi Penuh"}
        </button>
        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--stage-accent)] px-4 text-xs font-semibold text-[var(--stage-bg)] transition-transform active:scale-[0.97]"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="h-3.5 w-3.5" />
              Keluar Layar Penuh
            </>
          ) : (
            <>
              <Maximize2 className="h-3.5 w-3.5" />
              Layar Penuh
            </>
          )}
        </button>
      </div>
    </main>
  );
}
