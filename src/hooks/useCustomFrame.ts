"use client";

import { useEffect, useState } from "react";
import { CUSTOM_FRAME_ID } from "@/lib/types";
import { getBinaryFile, subscribeWallUpdates } from "@/lib/wallStore";

export function useCustomFrame(
  hasCustomFrame: boolean,
  updatedAt = 0,
  customFrameUrl?: string
): string | null {
  const [frameSrc, setFrameSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objUrl: string | null = null;

    const load = async () => {
      if (!hasCustomFrame) {
        if (objUrl) {
          URL.revokeObjectURL(objUrl);
          objUrl = null;
        }
        setFrameSrc(null);
        return;
      }
      if (customFrameUrl) {
        setFrameSrc(customFrameUrl);
        return;
      }
      try {
        const blob = await getBinaryFile(CUSTOM_FRAME_ID);
        if (!active) return;
        if (objUrl) {
          URL.revokeObjectURL(objUrl);
          objUrl = null;
        }
        if (blob) {
          objUrl = URL.createObjectURL(blob);
          setFrameSrc(objUrl);
        } else {
          setFrameSrc(null);
        }
      } catch {
        if (active) setFrameSrc(null);
      }
    };

    void load();
    const unsub = subscribeWallUpdates(() => {
      void load();
    });

    return () => {
      active = false;
      unsub();
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [hasCustomFrame, updatedAt, customFrameUrl]);

  return frameSrc;
}
