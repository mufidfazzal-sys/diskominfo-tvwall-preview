"use client";

import { useEffect, useState } from "react";
import { CUSTOM_LOGO_ID } from "@/lib/types";
import { getBinaryFile } from "@/lib/wallStore";

const DEFAULT_LOGO_PATH = "/assets/logo-pemkot-surabaya.svg";

export function useOrgLogo(
  hasCustomLogo: boolean,
  revision = 0,
  customLogoUrl?: string
): string {
  const [logoSrc, setLogoSrc] = useState<string>(DEFAULT_LOGO_PATH);

  useEffect(() => {
    let active = true;
    let objUrl: string | null = null;

    const load = async () => {
      if (!hasCustomLogo) {
        setLogoSrc(DEFAULT_LOGO_PATH);
        return;
      }
      if (customLogoUrl) {
        setLogoSrc(customLogoUrl);
        return;
      }
      try {
        const blob = await getBinaryFile(CUSTOM_LOGO_ID);
        if (!active) return;
        if (blob) {
          objUrl = URL.createObjectURL(blob);
          setLogoSrc(objUrl);
        } else {
          setLogoSrc(DEFAULT_LOGO_PATH);
        }
      } catch {
        if (active) setLogoSrc(DEFAULT_LOGO_PATH);
      }
    };

    void load();
    return () => {
      active = false;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [hasCustomLogo, revision, customLogoUrl]);

  return logoSrc;
}
