export type MediaKind =
  | "image"
  | "video"
  | "pdf"
  | "docx"
  | "xlsx"
  | "pptx"
  | "url";

export type WallAccentPreset = "midnight" | "pemkot-blue" | "emerald";

export type HeaderSizePreset = "compact" | "normal" | "large";

export type TickerDirection = "left" | "right";

export type TickerSizePreset = "sm" | "md" | "lg";

export type TickerThemePreset = "dark" | "pemkot-blue" | "gold-alert" | "crimson-urgent";

export type WallTemplatePreset =
  | "official-frame"
  | "command-center"
  | "auditorium-gold"
  | "studio-inset"
  | "kiosk-overlay";

export type CustomFrameKind = "image" | "video";

export type CustomFrameFit = "fill" | "contain" | "cover";

export type CustomFrameBlend = "normal" | "screen";

export type DisplayMode = "still" | "slideshow";

export type TransitionEffect = "none" | "fade" | "slide" | "zoom" | "reveal";

export interface WallItem {
  id: string;
  name: string;
  kind: MediaKind;
  mimeType: string;
  sizeBytes: number;
  url?: string;
  cloudUrl?: string;
  builtinPath?: string;
  enabled?: boolean;
  durationSec?: number;
  createdAt: number;
}

export interface WallSettings {
  fitMode: "contain" | "cover";
  showHeader: boolean;
  showClock: boolean;
  tickerEnabled: boolean;
  tickerText: string;
  tickerLabel: string;
  tickerShowLabel: boolean;
  tickerSpeedSec: number;
  tickerDurationSec: number;
  tickerDirection: TickerDirection;
  tickerSize: TickerSizePreset;
  tickerTheme: TickerThemePreset;
  videoLoop: boolean;
  videoMuted: boolean;
  officeZoom: number;
  pptxAutoAdvanceSec: number;
  displayMode: DisplayMode;
  autoRotateSec: number;
  transitionEffect: TransitionEffect;
  transitionDurationMs: number;
  orgTitle: string;
  orgSubtitle: string;
  panelHeading: string;
  panelSubheading: string;
  footerText: string;
  hasCustomLogo: boolean;
  customLogoUrl?: string;
  wallAccentPreset: WallAccentPreset;
  headerSize: HeaderSizePreset;
  displayScalePct: number;
  wallTemplate: WallTemplatePreset;
  hasCustomFrame: boolean;
  customFrameUrl?: string;
  customFrameKind: CustomFrameKind;
  customFrameFit: CustomFrameFit;
  customFrameBlend: CustomFrameBlend;
  customFrameOpacity: number;
  adminPin: string;
}

export interface WallState {
  items: WallItem[];
  activeId: string;
  settings: WallSettings;
  updatedAt: number;
}

export const CUSTOM_LOGO_ID = "custom-org-logo";

export const CUSTOM_FRAME_ID = "custom-wall-frame";

export const DEFAULT_SETTINGS: WallSettings = {
  fitMode: "contain",
  showHeader: true,
  showClock: true,
  tickerEnabled: true,
  tickerText: "",
  tickerLabel: "Informasi Pemkot",
  tickerShowLabel: true,
  tickerSpeedSec: 28,
  tickerDurationSec: 0,
  tickerDirection: "left",
  tickerSize: "md",
  tickerTheme: "dark",
  videoLoop: true,
  videoMuted: true,
  officeZoom: 100,
  pptxAutoAdvanceSec: 0,
  displayMode: "still",
  autoRotateSec: 15,
  transitionEffect: "fade",
  transitionDurationMs: 500,
  orgTitle: "Dinas Komunikasi dan Informatika Kota Surabaya",
  orgSubtitle: "Pemerintah Kota Surabaya",
  panelHeading: "Panel Kendali & Editor Konten TV Wall",
  panelSubheading:
    "Unggah video, gambar, dokumen Office, tautan YouTube/web, atur ukuran header, serta mode Still atau Slide Show untuk layar TV landscape.",
  footerText:
    "Dinas Komunikasi dan Informatika Kota Surabaya: Sistem TV Wall & Pratinjau Media by zainabie",
  hasCustomLogo: false,
  wallAccentPreset: "midnight",
  headerSize: "normal",
  displayScalePct: 100,
  wallTemplate: "official-frame",
  hasCustomFrame: false,
  customFrameKind: "image",
  customFrameFit: "fill",
  customFrameBlend: "normal",
  customFrameOpacity: 100,
  adminPin: "maszen",
};

export const STARTER_ITEMS: WallItem[] = [
  {
    id: "starter-balaikota",
    name: "Balai Kota Pemerintah Kota Surabaya",
    kind: "image",
    mimeType: "image/jpeg",
    sizeBytes: 171186,
    builtinPath: "/assets/balai-kota-surabaya.jpg",
    enabled: true,
    createdAt: 1733011200000,
  },
  {
    id: "starter-ppid",
    name: "Zona Informatif PPID Kota Surabaya",
    kind: "image",
    mimeType: "image/png",
    sizeBytes: 2224415,
    builtinPath: "/assets/sample-ppid-poster.png",
    enabled: true,
    createdAt: 1733011201000,
  },
  {
    id: "starter-portal",
    name: "Portal Resmi Pemerintah Kota Surabaya",
    kind: "url",
    mimeType: "text/uri-list",
    sizeBytes: 0,
    url: "https://surabaya.go.id",
    enabled: true,
    createdAt: 1733011202000,
  },
];
