"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { WallFrameShell } from "@/components/WallFrameShell";
import type { WallState } from "@/lib/types";
import {
  fetchRemoteWallState,
  getInitialWallState,
  getLocalMirrorState,
  loadWallState,
  saveLocalStateSnapshot,
  subscribeWallUpdates,
} from "@/lib/wallStore";

const REMOTE_POLL_INTERVAL_MS = 8000;

export function TvWallStageView() {
  const [state, setState] = useState<WallState>(() => getInitialWallState());
  const lastAppliedUpdatedAtRef = useRef<number>(0);

  useEffect(() => {
    let active = true;

    const applyIfNewer = (candidate: WallState, force = false) => {
      if (!active) return;
      if (
        force ||
        (candidate.updatedAt > 0 &&
          candidate.updatedAt !== lastAppliedUpdatedAtRef.current)
      ) {
        lastAppliedUpdatedAtRef.current = candidate.updatedAt;
        setState(candidate);
      }
    };

    const localInitial = getLocalMirrorState();
    applyIfNewer(localInitial, localInitial.updatedAt > 0);

    const syncLocal = () => {
      void loadWallState().then((loaded) => {
        if (loaded.updatedAt >= lastAppliedUpdatedAtRef.current) {
          applyIfNewer(loaded);
        }
      });
    };

    const syncRemote = (fresh = false) => {
      void fetchRemoteWallState(fresh).then((res) => {
        if (!active || !res) return;
        const remote = res.state;
        const isCloudActive = res.capabilities.storageMode !== "unconfigured";
        if (
          isCloudActive &&
          remote.updatedAt > 0 &&
          remote.updatedAt !== lastAppliedUpdatedAtRef.current
        ) {
          lastAppliedUpdatedAtRef.current = remote.updatedAt;
          setState(remote);
          void saveLocalStateSnapshot(remote);
        }
      });
    };

    syncLocal();
    syncRemote(true);

    const unsubLocal = subscribeWallUpdates(() => {
      syncLocal();
      syncRemote(true);
    });

    const pollTimer = window.setInterval(() => {
      syncRemote(false);
    }, REMOTE_POLL_INTERVAL_MS);

    return () => {
      active = false;
      unsubLocal();
      window.clearInterval(pollTimer);
    };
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
    <main className="tv-wall-viewport bg-[var(--stage-bg)]">
      <WallFrameShell
        activeItem={activeItem}
        settings={state.settings}
        fullViewport
        cleanDisplay
        frameRevision={state.updatedAt}
      />
    </main>
  );
}
