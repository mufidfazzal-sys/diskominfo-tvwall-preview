"use client";

import { useEffect, useMemo, useState } from "react";
import { WallFrameShell } from "@/components/WallFrameShell";
import type { WallState } from "@/lib/types";
import {
  getInitialWallState,
  getLocalMirrorState,
  loadWallState,
  subscribeWallUpdates,
} from "@/lib/wallStore";

export function TvWallStageView() {
  const [state, setState] = useState<WallState>(() => getInitialWallState());

  useEffect(() => {
    setState(getLocalMirrorState());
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

  const activeItem = useMemo(
    () =>
      enabledItems.find((it) => it.id === state.activeId) ??
      enabledItems[0] ??
      null,
    [enabledItems, state.activeId]
  );

  useEffect(() => {
    if (
      state.settings.displayMode !== "slideshow" ||
      enabledItems.length <= 1 ||
      !activeItem
    ) {
      return;
    }

    const durationSec = Math.max(
      3,
      activeItem.durationSec && activeItem.durationSec > 0
        ? activeItem.durationSec
        : state.settings.autoRotateSec > 0
          ? state.settings.autoRotateSec
          : 15
    );

    const timer = window.setTimeout(() => {
      setState((prev) => {
        const list = prev.items.filter((it) => it.enabled !== false);
        if (list.length <= 1) return prev;
        const currIdx = list.findIndex((it) => it.id === prev.activeId);
        const nextIdx = currIdx >= 0 ? (currIdx + 1) % list.length : 0;
        return { ...prev, activeId: list[nextIdx].id };
      });
    }, durationSec * 1000);

    return () => window.clearTimeout(timer);
  }, [
    state.settings.displayMode,
    state.settings.autoRotateSec,
    activeItem,
    enabledItems.length,
  ]);

  return (
    <main className="h-dvh w-screen overflow-hidden bg-[var(--stage-bg)]">
      <WallFrameShell
        activeItem={activeItem}
        settings={state.settings}
        fullViewport
        cleanDisplay
      />
    </main>
  );
}
