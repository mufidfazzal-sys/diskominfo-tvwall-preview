import { z } from "zod";
import { DEFAULT_SETTINGS, STARTER_ITEMS, type WallState } from "@/lib/types";

function isSafeHttpOrRelativeUrl(val: string): boolean {
  if (val.startsWith("/") && !val.startsWith("//")) return true;
  try {
    const u = new URL(val);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

const SafeUrlString = z
  .string()
  .trim()
  .max(2048)
  .refine(isSafeHttpOrRelativeUrl, "URL wajib diawali http://, https://, atau /");

export const WallItemSchema = z.object({
  id: z.string().min(1).max(120),
  name: z.string().min(1).max(200),
  kind: z.enum(["image", "video", "pdf", "docx", "xlsx", "pptx", "url"]),
  mimeType: z.string().max(120),
  sizeBytes: z.number().min(0).max(500 * 1024 * 1024),
  url: SafeUrlString.optional(),
  cloudUrl: SafeUrlString.optional(),
  builtinPath: SafeUrlString.optional(),
  enabled: z.boolean().optional(),
  durationSec: z.number().min(0).max(3600).optional(),
  createdAt: z.number().finite(),
});

export const WallSettingsSchema = z.object({
  fitMode: z.enum(["contain", "cover"]),
  showHeader: z.boolean(),
  showClock: z.boolean(),
  tickerEnabled: z.boolean(),
  tickerText: z.string().max(1000),
  tickerLabel: z.string().max(80),
  tickerShowLabel: z.boolean(),
  tickerSpeedSec: z.number().min(0).max(120),
  tickerDurationSec: z.number().min(0).max(600),
  tickerDirection: z.enum(["left", "right"]),
  tickerSize: z.enum(["sm", "md", "lg"]),
  tickerTheme: z.enum(["dark", "pemkot-blue", "gold-alert", "crimson-urgent"]),
  videoLoop: z.boolean(),
  videoMuted: z.boolean(),
  officeZoom: z.number().min(50).max(250),
  pptxAutoAdvanceSec: z.number().min(0).max(600),
  displayMode: z.enum(["still", "slideshow"]),
  autoRotateSec: z.number().min(0).max(3600),
  transitionEffect: z.enum(["none", "fade", "slide", "zoom", "reveal"]),
  transitionDurationMs: z.number().min(100).max(3000),
  orgTitle: z.string().max(160),
  orgSubtitle: z.string().max(160),
  panelHeading: z.string().max(200),
  panelSubheading: z.string().max(500),
  footerText: z.string().max(240),
  hasCustomLogo: z.boolean(),
  customLogoUrl: SafeUrlString.optional(),
  wallAccentPreset: z.enum(["midnight", "pemkot-blue", "emerald"]),
  headerSize: z.enum(["compact", "normal", "large"]),
  displayScalePct: z.number().min(70).max(125),
  wallTemplate: z.enum([
    "official-frame",
    "command-center",
    "auditorium-gold",
    "studio-inset",
    "kiosk-overlay",
  ]),
  hasCustomFrame: z.boolean(),
  customFrameUrl: SafeUrlString.optional(),
  customFrameKind: z.enum(["image", "video"]),
  customFrameFit: z.enum(["fill", "contain", "cover"]),
  customFrameBlend: z.enum(["normal", "screen"]),
  customFrameOpacity: z.number().min(10).max(100),
  adminPin: z.string().max(24),
});

export const WallStateSchema = z.object({
  items: z.array(WallItemSchema).min(1).max(100),
  activeId: z.string().max(120),
  settings: WallSettingsSchema,
  updatedAt: z.number().finite(),
});

export function getDefaultWallState(): WallState {
  return {
    items: STARTER_ITEMS,
    activeId: STARTER_ITEMS[0].id,
    settings: DEFAULT_SETTINGS,
    updatedAt: 0,
  };
}

export function sanitizePublicWallState(state: WallState): WallState {
  return {
    ...state,
    settings: {
      ...DEFAULT_SETTINGS,
      ...state.settings,
      adminPin: "",
    },
  };
}
