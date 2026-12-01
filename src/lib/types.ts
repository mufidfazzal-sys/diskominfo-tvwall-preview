export type MediaKind =
  | "image"
  | "video"
  | "pdf"
  | "docx"
  | "xlsx"
  | "pptx"
  | "url";

export interface WallItem {
  id: string;
  name: string;
  kind: MediaKind;
  mimeType: string;
  sizeBytes: number;
  url?: string;
  builtinPath?: string;
  createdAt: number;
}

export interface WallSettings {
  fitMode: "contain" | "cover";
  showHeader: boolean;
  showClock: boolean;
  tickerText: string;
  videoLoop: boolean;
  videoMuted: boolean;
  officeZoom: number;
  pptxAutoAdvanceSec: number;
}

export interface WallState {
  items: WallItem[];
  activeId: string;
  settings: WallSettings;
  updatedAt: number;
}

export const DEFAULT_SETTINGS: WallSettings = {
  fitMode: "contain",
  showHeader: true,
  showClock: true,
  tickerText: "",
  videoLoop: true,
  videoMuted: false,
  officeZoom: 100,
  pptxAutoAdvanceSec: 0,
};

export const STARTER_ITEMS: WallItem[] = [
  {
    id: "starter-balaikota",
    name: "Balai Kota Pemerintah Kota Surabaya",
    kind: "image",
    mimeType: "image/jpeg",
    sizeBytes: 171186,
    builtinPath: "/assets/balai-kota-surabaya.jpg",
    createdAt: 1733011200000,
  },
  {
    id: "starter-ppid",
    name: "Zona Informatif PPID Kota Surabaya",
    kind: "image",
    mimeType: "image/png",
    sizeBytes: 2224415,
    builtinPath: "/assets/sample-ppid-poster.png",
    createdAt: 1733011201000,
  },
  {
    id: "starter-portal",
    name: "Portal Resmi Pemerintah Kota Surabaya",
    kind: "url",
    mimeType: "text/uri-list",
    sizeBytes: 0,
    url: "https://surabaya.go.id",
    createdAt: 1733011202000,
  },
];
