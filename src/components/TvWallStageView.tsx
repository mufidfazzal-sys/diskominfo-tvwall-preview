"use client";

import { useEffect, useMemo, useState } from "react";
import { WallFrameShell } from "@/components/WallFrameShell";
import type { WallState } from "@/lib/types";
import {
  getInitialWallState,
  loadWallState,
  subscribeWallUpdates,
} from "@/lib/wallStore";

export function TvWallStageView() {
  const [state, setState] = useState<WallState>(() => getInitialWallState());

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

  const activeItem = useMemo(
    () =>
      enabledItems.find((it) => it.id === state.activeId) ??
      enabledItems[0] ??
      null,
    [enabledItems, state.activeId]
  );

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
