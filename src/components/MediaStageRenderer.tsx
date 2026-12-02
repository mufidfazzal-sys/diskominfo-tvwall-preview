"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileWarning,
  Loader2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { CSSProperties } from "react";
import type { TransitionEffect, WallItem, WallSettings } from "@/lib/types";
import {
  parseDocxHtml,
  parsePptxSlides,
  parseXlsxSheets,
  resolveUrlPresentation,
  type PptxSlideData,
  type SheetData,
} from "@/lib/officeParsers";
import { getBinaryFile } from "@/lib/wallStore";

const TRANSITION_CLASSES: Record<TransitionEffect, string> = {
  none: "tv-trans-none",
  fade: "tv-trans-fade",
  slide: "tv-trans-slide",
  zoom: "tv-trans-zoom",
  reveal: "tv-trans-reveal",
};

interface MediaStageRendererProps {
  item: WallItem | null;
  settings: WallSettings;
  compact?: boolean;
  cleanDisplay?: boolean;
  transitionKey?: string | number;
}

export function MediaStageRenderer({
  item,
  settings,
  compact = false,
  cleanDisplay = false,
  transitionKey,
}: MediaStageRendererProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [docxHtml, setDocxHtml] = useState<string>("");
  const [sheets, setSheets] = useState<SheetData[]>([]);
  const [activeSheetIdx, setActiveSheetIdx] = useState<number>(0);
  const [slides, setSlides] = useState<PptxSlideData[]>([]);
  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(0);
  const [docZoom, setDocZoom] = useState<number>(settings.officeZoom || 100);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setDocZoom(settings.officeZoom || 100);
  }, [settings.officeZoom]);

  useEffect(() => {
    let active = true;
    const urlsToRevoke: string[] = [];

    setBlobUrl(null);
    setDocxHtml("");
    setSheets([]);
    setActiveSheetIdx(0);
    setSlides([]);
    setActiveSlideIdx(0);
    setErrorMsg(null);

    if (!item) return;

    const loadMedia = async () => {
      if (item.kind === "url") {
        return;
      }

      const directSourceUrl = item.builtinPath || item.cloudUrl;
      if (
        directSourceUrl &&
        (item.kind === "image" || item.kind === "video" || item.kind === "pdf")
      ) {
        setBlobUrl(directSourceUrl);
        return;
      }

      setLoading(true);
      try {
        let buffer: ArrayBuffer | null = null;
        let localBlob: Blob | null = null;

        if (directSourceUrl) {
          const resp = await fetch(directSourceUrl);
          if (!resp.ok) {
            throw new Error(`HTTP ${resp.status}`);
          }
          buffer = await resp.arrayBuffer();
        } else {
          localBlob = await getBinaryFile(item.id);
        }
        if (!active) return;

        if (!buffer && !localBlob) {
          setErrorMsg(
            "Berkas belum tersinkron ke cloud (Vercel Blob) atau tidak ada di browser perangkat ini."
          );
          return;
        }

        if (
          localBlob &&
          (item.kind === "image" || item.kind === "video" || item.kind === "pdf")
        ) {
          const objUrl = URL.createObjectURL(localBlob);
          urlsToRevoke.push(objUrl);
          setBlobUrl(objUrl);
        } else if (item.kind === "docx") {
          const buf = buffer ?? (await localBlob!.arrayBuffer());
          const parsed = await parseDocxHtml(buf);
          if (!active) return;
          setDocxHtml(parsed.html);
        } else if (item.kind === "xlsx") {
          const buf = buffer ?? (await localBlob!.arrayBuffer());
          const parsed = await parseXlsxSheets(buf);
          if (!active) return;
          setSheets(parsed);
        } else if (item.kind === "pptx") {
          const buf = buffer ?? (await localBlob!.arrayBuffer());
          const parsed = await parsePptxSlides(buf);
          urlsToRevoke.push(...parsed.cleanupUrls);
          if (!active) return;
          setSlides(parsed.slides);
        }
      } catch (err) {
        if (!active) return;
        setErrorMsg(
          err instanceof Error
            ? `Gagal memuat pratinjau berkas: ${err.message}`
            : "Berkas tidak dapat diproses di browser."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadMedia();

    return () => {
      active = false;
      for (const u of urlsToRevoke) {
        URL.revokeObjectURL(u);
      }
    };
  }, [item]);

  useEffect(() => {
    if (
      item?.kind !== "pptx" ||
      slides.length <= 1 ||
      settings.pptxAutoAdvanceSec <= 0
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % slides.length);
    }, settings.pptxAutoAdvanceSec * 1000);
    return () => window.clearInterval(timer);
  }, [item?.kind, slides.length, settings.pptxAutoAdvanceSec]);

  if (!item) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[var(--stage-bg)] p-6 text-center text-sm text-[var(--stage-muted)]">
        Belum ada sumber aktif. Pilih berkas atau masukkan Link URL di halaman Admin (/admin).
      </div>
    );
  }

  if (loading) {
    return (
      <div className="tv-stack-gap flex h-full w-full flex-col items-center justify-center bg-[var(--stage-bg)] p-6 text-[var(--stage-ink)]">
        <Loader2 className="h-7 w-7 animate-spin text-[var(--stage-accent)]" />
        <p className="text-sm text-[var(--stage-muted)]">
          {cleanDisplay
            ? "Memuat tampilan..."
            : `Memproses pratinjau ${item.name}...`}
        </p>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="tv-stack-gap flex h-full w-full flex-col items-center justify-center bg-[var(--stage-bg)] p-6 text-center text-[var(--stage-ink)]">
        <FileWarning className="h-8 w-8 text-[var(--stage-gold)]" />
        <p className="max-w-md text-sm text-[var(--stage-muted)]">{errorMsg}</p>
      </div>
    );
  }

  const fitClass =
    settings.fitMode === "cover" ? "object-cover" : "object-contain";
  const transClass =
    TRANSITION_CLASSES[settings.transitionEffect ?? "fade"] ?? "tv-trans-fade";
  const transStyle = {
    "--tv-trans-ms": `${settings.transitionDurationMs || 500}ms`,
  } as CSSProperties;
  const stageKey = `${item.id}-${transitionKey ?? 0}`;

  if (item.kind === "image" && blobUrl) {
    return (
      <div
        key={stageKey}
        style={transStyle}
        className={`${transClass} relative h-full w-full overflow-hidden bg-[var(--stage-bg)]`}
      >
        <img
          src={blobUrl}
          alt={item.name}
          className={`tv-media-fill ${fitClass}`}
        />
      </div>
    );
  }

  if (item.kind === "video" && blobUrl) {
    return (
      <div
        key={stageKey}
        style={transStyle}
        className={`${transClass} relative h-full w-full overflow-hidden bg-[var(--stage-bg)]`}
      >
        <video
          key={`${item.id}-${settings.videoLoop}-${settings.videoMuted}-${cleanDisplay}`}
          src={blobUrl}
          controls={!cleanDisplay}
          autoPlay
          playsInline
          loop={settings.videoLoop}
          muted={settings.videoMuted}
          className={`tv-media-fill ${fitClass}`}
        />
      </div>
    );
  }

  if (item.kind === "pdf" && blobUrl) {
    return (
      <div
        key={stageKey}
        style={transStyle}
        className={`${transClass} relative flex h-full w-full flex-col bg-[var(--stage-bg)]`}
      >
        <iframe
          src={blobUrl}
          title={item.name}
          className="h-full w-full flex-1 border-0 bg-white"
        />
        {!cleanDisplay && (
          <a
            href={blobUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-3 right-3 inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[var(--stage-rule)] bg-[var(--stage-header)] px-4 text-xs font-semibold text-[var(--stage-ink)] shadow-lg transition-transform active:scale-[0.97]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Buka PDF Penuh
          </a>
        )}
      </div>
    );
  }

  if (item.kind === "docx") {
    return (
      <div
        key={stageKey}
        style={transStyle}
        className={`${transClass} flex h-full w-full flex-col overflow-hidden bg-[var(--stage-surface)]`}
      >
        {!cleanDisplay && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--stage-rule)] bg-[var(--stage-header)] px-4 py-2 text-xs text-[var(--stage-ink)]">
            <span className="truncate font-semibold">
              Pratinjau Dokumen Word: {item.name}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDocZoom((z) => Math.max(70, z - 15))}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--stage-rule)] px-3 text-xs text-[var(--stage-ink)] transition-transform active:scale-[0.97]"
                aria-label="Perkecil teks dokumen"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono-num min-w-[4ch] text-center">
                {docZoom}%
              </span>
              <button
                type="button"
                onClick={() => setDocZoom((z) => Math.min(180, z + 15))}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--stage-rule)] px-3 text-xs text-[var(--stage-ink)] transition-transform active:scale-[0.97]"
                aria-label="Perbesar teks dokumen"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div
            className="docx-preview-surface mx-auto max-w-4xl rounded-lg p-6 shadow-md sm:p-10"
            style={{ fontSize: `${(16 * docZoom) / 100}px` }}
            dangerouslySetInnerHTML={{
              __html:
                docxHtml ||
                "<p>Dokumen kosong atau tidak memiliki teks yang dapat dirender.</p>",
            }}
          />
        </div>
      </div>
    );
  }

  if (item.kind === "xlsx") {
    const activeSheet = sheets[activeSheetIdx];
    return (
      <div
        key={stageKey}
        style={transStyle}
        className={`${transClass} flex h-full w-full flex-col overflow-hidden bg-[var(--stage-surface)]`}
      >
        {!cleanDisplay && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--stage-rule)] bg-[var(--stage-header)] px-4 py-2">
            <div className="flex flex-wrap gap-1.5">
              {sheets.map((s, idx) => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => setActiveSheetIdx(idx)}
                  className={`min-h-[36px] whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition-transform active:scale-[0.97] ${
                    idx === activeSheetIdx
                      ? "border-[var(--stage-gold)] bg-[var(--stage-surface)] text-[var(--stage-ink)]"
                      : "border-[var(--stage-rule)] text-[var(--stage-muted)]"
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
            {activeSheet?.truncated && (
              <span className="text-xs text-[var(--stage-gold)]">
                Menampilkan 400 baris pertama
              </span>
            )}
          </div>
        )}
        <div className="flex-1 overflow-auto bg-white p-3 text-slate-900">
          {activeSheet && activeSheet.rows.length > 0 ? (
            <table className="font-mono-num w-full border-collapse text-left text-xs sm:text-sm">
              <tbody>
                {activeSheet.rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={
                      rIdx === 0
                        ? "bg-slate-100 font-bold text-slate-900"
                        : "odd:bg-white even:bg-slate-50"
                    }
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="border border-slate-200 px-3 py-2 align-top"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="p-6 text-sm text-slate-600">
              Lembar kerja Excel kosong.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (item.kind === "pptx") {
    const slide = slides[activeSlideIdx];
    return (
      <div
        key={stageKey}
        style={transStyle}
        className={`${transClass} flex h-full w-full flex-col overflow-hidden bg-[var(--stage-bg)] text-[var(--stage-ink)]`}
      >
        <div className="flex flex-1 flex-col justify-between overflow-y-auto p-6 sm:p-10">
          {slide ? (
            <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-6">
              {slide.texts.length > 0 && (
                <div className="space-y-3 rounded-xl border border-[var(--stage-rule)] bg-[var(--stage-surface)] p-6">
                  {slide.texts.map((line, i) => (
                    <p
                      key={i}
                      className={
                        i === 0
                          ? `font-bold leading-snug text-[var(--stage-ink)] ${
                              compact ? "text-lg" : "text-2xl sm:text-3xl"
                            }`
                          : `leading-relaxed text-[var(--stage-muted)] ${
                              compact ? "text-xs" : "text-base sm:text-lg"
                            }`
                      }
                    >
                      {line}
                    </p>
                  ))}
                </div>
              )}
              {slide.images.length > 0 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {slide.images.map((imgSrc, i) => (
                    <img
                      key={i}
                      src={imgSrc}
                      alt={`Visual slide ${slide.index} bagian ${i + 1}`}
                      className="max-h-[45vh] w-full rounded-lg border border-[var(--stage-rule)] bg-black/40 object-contain p-2"
                    />
                  ))}
                </div>
              )}
              {slide.texts.length === 0 && slide.images.length === 0 && (
                <p className="text-center text-sm text-[var(--stage-muted)]">
                  Slide {slide.index} tidak berisi teks atau gambar tertanam.
                </p>
              )}
            </div>
          ) : (
            <p className="text-center text-sm text-[var(--stage-muted)]">
              Tidak ada slide yang dapat diekstrak dari berkas PowerPoint ini.
            </p>
          )}
        </div>

        {!cleanDisplay && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--stage-rule)] bg-[var(--stage-header)] px-4 py-2 text-xs">
            <span className="text-[var(--stage-muted)]">
              Pratinjau slide PPTX lokal (untuk animasi kompleks disarankan ekspor PDF)
            </span>
            {slides.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={slides.length <= 1}
                  onClick={() =>
                    setActiveSlideIdx(
                      (prev) => (prev - 1 + slides.length) % slides.length
                    )
                  }
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--stage-rule)] px-3 text-[var(--stage-ink)] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelum
                </button>
                <span className="font-mono-num px-2 font-semibold">
                  Slide {activeSlideIdx + 1} / {slides.length}
                </span>
                <button
                  type="button"
                  disabled={slides.length <= 1}
                  onClick={() =>
                    setActiveSlideIdx((prev) => (prev + 1) % slides.length)
                  }
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--stage-rule)] px-3 text-[var(--stage-ink)] disabled:opacity-40"
                >
                  Berikut
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (item.kind === "url" && item.url) {
    const resolved = resolveUrlPresentation(item.url, {
      loop: settings.videoLoop,
      muted: settings.videoMuted,
    });

    return (
      <div
        key={stageKey}
        style={transStyle}
        className={`${transClass} relative flex h-full w-full flex-col bg-[var(--stage-bg)]`}
      >
        {!cleanDisplay && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--stage-rule)] bg-[var(--stage-header)] px-4 py-2 text-xs text-[var(--stage-ink)]">
            <span className="shrink-0 rounded-full border border-[var(--stage-rule)] bg-[var(--stage-surface)] px-2.5 py-0.5 font-semibold text-[var(--stage-accent)]">
              {resolved.providerLabel}
            </span>
            <span className="font-mono-num min-w-0 flex-1 truncate text-[var(--stage-muted)]">
              {item.url}
            </span>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--stage-rule)] bg-[var(--stage-surface)] px-3 font-semibold text-[var(--stage-ink)] transition-transform active:scale-[0.97]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Buka Tab Penuh
            </a>
          </div>
        )}

        {resolved.mode === "image" ? (
          <div className="relative min-h-0 w-full flex-1 overflow-hidden bg-[var(--stage-bg)]">
            <img
              src={resolved.src}
              alt={item.name}
              className={`tv-media-fill ${fitClass}`}
            />
          </div>
        ) : resolved.mode === "video" ? (
          <div className="relative min-h-0 w-full flex-1 overflow-hidden bg-[var(--stage-bg)]">
            <video
              key={`${resolved.src}-${settings.videoLoop}-${settings.videoMuted}-${cleanDisplay}`}
              src={resolved.src}
              controls={!cleanDisplay}
              autoPlay
              playsInline
              loop={settings.videoLoop}
              muted={settings.videoMuted}
              className={`tv-media-fill ${fitClass}`}
            />
          </div>
        ) : (
          <iframe
            key={resolved.src}
            src={resolved.src}
            title={item.name}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="h-full w-full flex-1 border-0 bg-white"
          />
        )}
      </div>
    );
  }

  return null;
}
