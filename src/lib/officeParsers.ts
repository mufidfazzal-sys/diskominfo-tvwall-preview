import { z } from "zod";
import type { MediaKind } from "./types";

const ALLOWED_EXTENSIONS: Record<string, MediaKind> = {
  png: "image",
  jpg: "image",
  jpeg: "image",
  webp: "image",
  gif: "image",
  svg: "image",
  bmp: "image",
  mp4: "video",
  webm: "video",
  mov: "video",
  m4v: "video",
  pdf: "pdf",
  docx: "docx",
  xlsx: "xlsx",
  xls: "xlsx",
  csv: "xlsx",
  pptx: "pptx",
};

export const UrlInputSchema = z
  .string()
  .trim()
  .min(4, "Masukkan alamat URL yang valid")
  .max(2048, "URL terlalu panjang")
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL wajib diawali http:// atau https://" }
  );

export interface ResolvedUrlTarget {
  mode: "iframe" | "image" | "video";
  src: string;
  providerLabel: string;
  isAutoEmbed: boolean;
}

function extractYouTubeId(url: URL): { videoId?: string; listId?: string; start?: string } {
  const host = url.hostname.replace(/^www\./i, "").toLowerCase();
  const startRaw = url.searchParams.get("t") || url.searchParams.get("start") || "";
  const start = startRaw.replace(/s$/i, "").match(/^\d+$/)?.[0];
  const listId = url.searchParams.get("list") || undefined;

  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    return { videoId: id, listId, start };
  }

  if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com" ||
    host === "youtube-nocookie.com"
  ) {
    const parts = url.pathname.split("/").filter(Boolean);
    if (url.pathname === "/watch") {
      return { videoId: url.searchParams.get("v") || undefined, listId, start };
    }
    if (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") {
      return { videoId: parts[1], listId, start };
    }
    if (parts[0] === "playlist" && listId) {
      return { listId };
    }
  }
  return {};
}

export function resolveUrlPresentation(
  rawUrl: string,
  opts?: { loop?: boolean; muted?: boolean }
): ResolvedUrlTarget {
  try {
    const u = new URL(rawUrl);
    const pathLower = u.pathname.toLowerCase();

    if (/\.(png|jpe?g|webp|gif|svg|bmp)$/i.test(pathLower)) {
      return {
        mode: "image",
        src: rawUrl,
        providerLabel: "Tautan Gambar Langsung",
        isAutoEmbed: true,
      };
    }

    if (/\.(mp4|webm|mov|m4v)$/i.test(pathLower)) {
      return {
        mode: "video",
        src: rawUrl,
        providerLabel: "Tautan Video Langsung",
        isAutoEmbed: true,
      };
    }

    const yt = extractYouTubeId(u);
    if (yt.videoId || yt.listId) {
      const params = new URLSearchParams({
        autoplay: "1",
        rel: "0",
        modestbranding: "1",
        playsinline: "1",
        mute: opts?.muted ? "1" : "0",
      });
      if (yt.start) params.set("start", yt.start);
      if (yt.videoId) {
        if (opts?.loop) {
          params.set("loop", "1");
          params.set("playlist", yt.videoId);
        }
        return {
          mode: "iframe",
          src: `https://www.youtube.com/embed/${encodeURIComponent(yt.videoId)}?${params.toString()}`,
          providerLabel: "YouTube Embed",
          isAutoEmbed: true,
        };
      }
      if (yt.listId) {
        params.set("list", yt.listId);
        if (opts?.loop) params.set("loop", "1");
        return {
          mode: "iframe",
          src: `https://www.youtube.com/embed/videoseries?${params.toString()}`,
          providerLabel: "YouTube Playlist Embed",
          isAutoEmbed: true,
        };
      }
    }

    const host = u.hostname.replace(/^www\./i, "").toLowerCase();
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const vimeoId = u.pathname.split("/").filter(Boolean).pop();
      if (vimeoId && /^\d+$/.test(vimeoId)) {
        const vp = new URLSearchParams({
          autoplay: "1",
          muted: opts?.muted ? "1" : "0",
          loop: opts?.loop ? "1" : "0",
        });
        return {
          mode: "iframe",
          src: `https://player.vimeo.com/video/${vimeoId}?${vp.toString()}`,
          providerLabel: "Vimeo Embed",
          isAutoEmbed: true,
        };
      }
    }

    if (host === "drive.google.com") {
      const m = u.pathname.match(/\/file\/d\/([^/]+)/);
      if (m?.[1]) {
        return {
          mode: "iframe",
          src: `https://drive.google.com/file/d/${m[1]}/preview`,
          providerLabel: "Google Drive Preview",
          isAutoEmbed: true,
        };
      }
    }

    if (host === "docs.google.com") {
      const pres = u.pathname.match(/\/presentation\/d\/([^/]+)/);
      if (pres?.[1]) {
        return {
          mode: "iframe",
          src: `https://docs.google.com/presentation/d/${pres[1]}/embed?start=true&loop=true&delayms=5000`,
          providerLabel: "Google Slides Embed",
          isAutoEmbed: true,
        };
      }
      const doc = u.pathname.match(/\/(document|spreadsheets)\/d\/([^/]+)/);
      if (doc?.[1] && doc?.[2]) {
        return {
          mode: "iframe",
          src: `https://docs.google.com/${doc[1]}/d/${doc[2]}/preview`,
          providerLabel:
            doc[1] === "spreadsheets"
              ? "Google Sheets Preview"
              : "Google Docs Preview",
          isAutoEmbed: true,
        };
      }
    }

    return {
      mode: "iframe",
      src: rawUrl,
      providerLabel: "Situs Web Eksternal",
      isAutoEmbed: false,
    };
  } catch {
    return {
      mode: "iframe",
      src: rawUrl,
      providerLabel: "Situs Web Eksternal",
      isAutoEmbed: false,
    };
  }
}

export function detectMediaKind(file: File): MediaKind | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (ext && ext in ALLOWED_EXTENSIONS) {
    return ALLOWED_EXTENSIONS[ext];
  }
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (file.type === "application/pdf") return "pdf";
  return null;
}

export interface SheetData {
  name: string;
  rows: string[][];
  truncated: boolean;
}

export interface PptxSlideData {
  index: number;
  texts: string[];
  images: string[];
}

export async function parseDocxHtml(buffer: ArrayBuffer): Promise<{
  html: string;
  warnings: string[];
}> {
  const mammoth = await import("mammoth");
  const DOMPurify = (await import("dompurify")).default;
  const result = await mammoth.convertToHtml({ arrayBuffer: buffer });
  const cleanHtml = DOMPurify.sanitize(result.value, {
    USE_PROFILES: { html: true },
  });
  return {
    html: cleanHtml,
    warnings: result.messages.map((m) => m.message),
  };
}

export async function parseXlsxSheets(buffer: ArrayBuffer): Promise<SheetData[]> {
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(buffer, { type: "array" });
  const MAX_ROWS = 400;

  return workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name];
    const raw = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: "",
    });
    const truncated = raw.length > MAX_ROWS;
    const rows = raw.slice(0, MAX_ROWS).map((row) =>
      Array.isArray(row) ? row.map((cell) => String(cell ?? "")) : []
    );
    return { name, rows, truncated };
  });
}

function getSlideNumber(path: string): number {
  const match = path.match(/slide(\d+)\.xml$/i);
  return match ? Number(match[1]) : 9999;
}

export async function parsePptxSlides(
  buffer: ArrayBuffer
): Promise<{ slides: PptxSlideData[]; cleanupUrls: string[] }> {
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(buffer);
  const slidePaths = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => getSlideNumber(a) - getSlideNumber(b));

  const parser = new DOMParser();
  const cleanupUrls: string[] = [];
  const slides: PptxSlideData[] = [];

  for (let i = 0; i < slidePaths.length; i++) {
    const slidePath = slidePaths[i];
    const xmlStr = await zip.files[slidePath].async("string");
    const doc = parser.parseFromString(xmlStr, "application/xml");

    const paragraphs: string[] = [];
    const pNodes = Array.from(doc.getElementsByTagName("a:p"));
    for (const p of pNodes) {
      const tNodes = Array.from(p.getElementsByTagName("a:t"));
      const line = tNodes
        .map((t) => t.textContent ?? "")
        .join("")
        .trim();
      if (line) paragraphs.push(line);
    }

    const slideFile = slidePath.split("/").pop() ?? "";
    const relsPath = `ppt/slides/_rels/${slideFile}.rels`;
    const images: string[] = [];

    if (zip.files[relsPath]) {
      const relsXml = await zip.files[relsPath].async("string");
      const relsDoc = parser.parseFromString(relsXml, "application/xml");
      const relNodes = Array.from(relsDoc.getElementsByTagName("Relationship"));
      for (const rel of relNodes) {
        const typeAttr = rel.getAttribute("Type") ?? "";
        const target = rel.getAttribute("Target") ?? "";
        if (!typeAttr.endsWith("/image") || !target) continue;

        const normalized = target.replace(/^\.\.\//, "ppt/");
        const mediaEntry = zip.files[normalized];
        if (mediaEntry) {
          const blob = await mediaEntry.async("blob");
          const objUrl = URL.createObjectURL(blob);
          cleanupUrls.push(objUrl);
          images.push(objUrl);
        }
      }
    }

    slides.push({
      index: i + 1,
      texts: paragraphs,
      images,
    });
  }

  return { slides, cleanupUrls };
}
