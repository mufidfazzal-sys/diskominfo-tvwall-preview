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
