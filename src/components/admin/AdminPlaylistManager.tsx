"use client";

import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Monitor,
  Play,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import {
  detectMediaKind,
  resolveUrlPresentation,
  UrlInputSchema,
} from "@/lib/officeParsers";
import type {
  DisplayMode,
  TransitionEffect,
  WallItem,
  WallSettings,
} from "@/lib/types";
import { formatBytes, getKindLabel, saveBinaryFile } from "@/lib/wallStore";

interface AdminPlaylistManagerProps {
  items: WallItem[];
  previewId: string;
  liveActiveId: string;
  settings: WallSettings;
  onSelectPreview: (id: string) => void;
  onPushToWall: (id: string) => void;
  onAddItems: (newItems: WallItem[]) => void;
  onUpdateItem: (id: string, patch: Partial<WallItem>) => void;
  onCommitItemEdits?: () => void;
  onMoveItem: (idx: number, dir: -1 | 1) => void;
  onToggleItem: (item: WallItem) => void;
  onDeleteItem: (item: WallItem) => void;
  onChangeDisplaySettings: (patch: Partial<WallSettings>) => void;
  onUploadCloudFile?: (
    file: File
  ) => Promise<{ url?: string; skipped?: boolean; error?: string }>;
}

export function AdminPlaylistManager({
  items,
  previewId,
  liveActiveId,
  settings,
  onSelectPreview,
  onPushToWall,
  onAddItems,
  onUpdateItem,
  onCommitItemEdits,
  onMoveItem,
  onToggleItem,
  onDeleteItem,
  onChangeDisplaySettings,
  onUploadCloudFile,
}: AdminPlaylistManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlTitle, setUrlTitle] = useState<string>("");
  const [urlInput, setUrlInput] = useState<string>("");
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadStatus(null);
    const added: WallItem[] = [];
    const rejected: string[] = [];
    let cloudUploadedCount = 0;
    let blobMissingNotice = false;

    for (const file of Array.from(files)) {
      const kind = detectMediaKind(file);
      if (!kind) {
        rejected.push(file.name);
        continue;
      }
      const id = `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await saveBinaryFile(id, file);

      let cloudUrl: string | undefined;
      if (onUploadCloudFile) {
        setUploadStatus(`Mengunggah "${file.name}" ke Cloud Storage...`);
        const cloudRes = await onUploadCloudFile(file);
        if (cloudRes.url) {
          cloudUrl = cloudRes.url;
          cloudUploadedCount += 1;
        } else if (cloudRes.skipped) {
          blobMissingNotice = true;
        }
      }

      added.push({
        id,
        name: file.name,
        kind,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        cloudUrl,
        enabled: true,
        createdAt: Date.now(),
      });
    }

    if (added.length > 0) {
      onAddItems(added);
      if (cloudUploadedCount > 0) {
        setUploadStatus(
          `${added.length} berkas tersimpan & terunggah ke Cloud (siap tampil di Smart TV LG).`
        );
      } else if (blobMissingNotice) {
        setUploadStatus(
          `${added.length} berkas tersimpan lokal di browser ini (tambahkan Vercel Blob agar file upload bisa tampil di Smart TV LG).`
        );
      } else {
        setUploadStatus(
          `${added.length} berkas berhasil ditambahkan & siap dipratinjau.`
        );
      }
    }
    if (rejected.length > 0) {
      setUploadStatus(`Format tidak didukung: ${rejected.join(", ")}.`);
    }
  };

  const handleAddUrl = () => {
    setUrlError(null);
    const parsed = UrlInputSchema.safeParse(urlInput);
    if (!parsed.success) {
      setUrlError(parsed.error.issues[0]?.message ?? "URL tidak valid");
      return;
    }
    const cleanUrl = parsed.data;
    const hostLabel = (() => {
      try {
        return new URL(cleanUrl).hostname;
      } catch {
        return cleanUrl;
      }
    })();

    const item: WallItem = {
      id: `url-${Date.now()}`,
      name: urlTitle.trim() || hostLabel,
      kind: "url",
      mimeType: "text/uri-list",
      sizeBytes: 0,
      url: cleanUrl,
      enabled: true,
      createdAt: Date.now(),
    };
    onAddItems([item]);
    setUrlTitle("");
    setUrlInput("");
  };

  return (
    <section className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-5">
      {/* Mode Tayang & Transisi */}
      <div className="border-b border-[var(--color-rule)] pb-5">
        <h2 className="text-base font-bold text-[var(--color-ink)]">
          Mode Tayang, Slide Show, Still, & Efek Transisi
        </h2>
        <p className="mt-0.5 text-xs text-[var(--color-muted)]">
          Pilih apakah layar TV diam pada 1 konten (Still) atau berputar otomatis (Slide Show) beserta efek transisinya.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <span className="block text-xs font-semibold text-[var(--color-ink-2)]">
              Mode Putar Layar TV
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] p-1">
              {(["still", "slideshow"] as DisplayMode[]).map((mode) => {
                const active = (settings.displayMode ?? "still") === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      onChangeDisplaySettings({
                        displayMode: mode,
                        autoRotateSec:
                          mode === "slideshow" && settings.autoRotateSec <= 0
                            ? 15
                            : settings.autoRotateSec,
                      })
                    }
                    className={`min-h-[40px] whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[var(--color-accent)] text-[var(--color-accent-ink)]"
                        : "text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)]"
                    }`}
                  >
                    {mode === "still" ? "Still (1 Konten)" : "Slide Show"}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="slideshow-interval-select"
              className="block text-xs font-semibold text-[var(--color-ink-2)]"
            >
              Interval Default Slide Show
            </label>
            <select
              id="slideshow-interval-select"
              disabled={settings.displayMode !== "slideshow"}
              value={settings.autoRotateSec > 0 ? settings.autoRotateSec : 15}
              onChange={(e) =>
                onChangeDisplaySettings({
                  autoRotateSec: Number(e.target.value),
                })
              }
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-semibold text-[var(--color-ink)] disabled:opacity-45"
            >
              <option value={5}>5 Detik</option>
              <option value={10}>10 Detik</option>
              <option value={15}>15 Detik</option>
              <option value={30}>30 Detik</option>
              <option value={45}>45 Detik</option>
              <option value={60}>60 Detik</option>
              <option value={120}>2 Menit</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="transition-effect-select"
              className="block text-xs font-semibold text-[var(--color-ink-2)]"
            >
              Efek Transisi Konten
            </label>
            <select
              id="transition-effect-select"
              value={settings.transitionEffect ?? "fade"}
              onChange={(e) =>
                onChangeDisplaySettings({
                  transitionEffect: e.target.value as TransitionEffect,
                })
              }
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-semibold text-[var(--color-ink)]"
            >
              <option value="fade">Fade Halus</option>
              <option value="slide">Geser Horizontal (Slide)</option>
              <option value="zoom">Zoom Sinematik</option>
              <option value="reveal">Reveal Lembut</option>
              <option value="none">Instan (Tanpa Transisi)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="transition-duration-select"
              className="block text-xs font-semibold text-[var(--color-ink-2)]"
            >
              Kecepatan Transisi
            </label>
            <select
              id="transition-duration-select"
              disabled={settings.transitionEffect === "none"}
              value={settings.transitionDurationMs || 500}
              onChange={(e) =>
                onChangeDisplaySettings({
                  transitionDurationMs: Number(e.target.value),
                })
              }
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-semibold text-[var(--color-ink)] disabled:opacity-45"
            >
              <option value={300}>Cepat (300 ms)</option>
              <option value={500}>Normal (500 ms)</option>
              <option value={800}>Lambat Sinematik (800 ms)</option>
              <option value={1100}>Sangat Halus (1100 ms)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tambah Berkas (Drag & Drop) & URL Langsung di Admin */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleFilesSelected(e.dataTransfer.files);
        }}
        className={`border-b border-[var(--color-rule)] py-4 transition-colors ${
          isDragging ? "rounded-lg bg-[var(--color-accent-wash)] px-3" : ""
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[var(--color-ink)]">
              Unggah atau Tarik Berkas & Tautan Baru ({items.length})
            </h3>
            <p className="text-xs text-[var(--color-muted)]">
              Tarik & lepas file ke sini — MP4, WebM, PNG, JPG, PDF, DOCX, XLSX, PPTX, atau Link URL.
            </p>
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*,.pdf,.docx,.xlsx,.xls,.csv,.pptx"
              onChange={(e) => void handleFilesSelected(e.target.files)}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 text-xs font-semibold text-[var(--color-ink)] transition-transform active:scale-[0.97] hover:bg-[var(--color-paper-3)]"
            >
              <Upload className="h-3.5 w-3.5" />
              Unggah Berkas
            </button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-12">
          <input
            type="text"
            value={urlTitle}
            onChange={(e) => setUrlTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder="Label URL (opsional)"
            className="min-h-[44px] rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)] sm:col-span-4"
          />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              if (urlError) setUrlError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder="https://www.youtube.com/watch?v=... atau https://..."
            className="min-h-[44px] rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)] sm:col-span-5"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 text-xs font-semibold text-[var(--color-ink)] transition-transform active:scale-[0.97] hover:bg-[var(--color-paper-3)] sm:col-span-3"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah URL
          </button>
        </div>
        <p className="mt-2 text-xs text-[var(--color-muted)]">
          Mendukung konversi otomatis link YouTube (watch, youtu.be, shorts, live), Vimeo, Google Drive/Docs/Slides, tautan gambar/video langsung, dan situs web yang mengizinkan embed.
        </p>

        {(uploadStatus || urlError) && (
          <p
            className={`mt-2 text-xs font-medium ${
              urlError ? "text-[var(--color-danger)]" : "text-[var(--color-accent)]"
            }`}
          >
            {urlError ?? uploadStatus}
          </p>
        )}
      </div>

      {/* Daftar Edit Konten */}
      <ul className="mt-4 flex flex-col gap-3">
        {items.map((item, idx) => {
          const isEnabled = item.enabled !== false;
          const isPreviewing = item.id === previewId;
          const isLive = item.id === liveActiveId;
          return (
            <li
              key={item.id}
              className={`rounded-lg border p-3 transition-colors ${
                isPreviewing
                  ? "border-[var(--color-accent)] bg-[var(--color-accent-wash)]"
                  : isEnabled
                    ? "border-[var(--color-rule)] bg-[var(--color-paper)]"
                    : "border-dashed border-[var(--color-rule)] bg-[var(--color-paper-3)] opacity-75"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num w-6 text-xs font-bold text-[var(--color-muted)]">
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => onUpdateItem(item.id, { name: e.target.value })}
                  onBlur={() => onCommitItemEdits?.()}
                  aria-label={`Judul item ${idx + 1}`}
                  className="min-h-[40px] min-w-0 flex-1 rounded border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 text-sm font-semibold text-[var(--color-ink)]"
                />
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSelectPreview(item.id)}
                    className={`inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded border px-2.5 text-xs font-semibold ${
                      isPreviewing
                        ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-accent-ink)]"
                        : "border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)]"
                    }`}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Pratinjau
                  </button>
                  <button
                    type="button"
                    onClick={() => onPushToWall(item.id)}
                    aria-label={`Tayangkan ${item.name}`}
                    className={`inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded border px-2.5 text-xs font-semibold ${
                      isLive
                        ? "border-[var(--color-accent)] bg-[var(--color-paper)] text-[var(--color-accent)]"
                        : "border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)]"
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    {isLive ? "Aktif" : "Tayang"}
                  </button>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMoveItem(idx, -1)}
                    aria-label="Naikkan urutan"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)] disabled:opacity-35"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => onMoveItem(idx, 1)}
                    aria-label="Turunkan urutan"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)] disabled:opacity-35"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleItem(item)}
                    aria-label={
                      isEnabled ? "Sembunyikan konten" : "Tampilkan konten"
                    }
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)]"
                  >
                    {isEnabled ? (
                      <Eye className="h-4 w-4 text-[var(--color-accent)]" />
                    ) : (
                      <EyeOff className="h-4 w-4 text-[var(--color-muted)]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item)}
                    aria-label={`Hapus ${item.name}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-danger)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pl-8">
                <span className="font-mono-num text-xs text-[var(--color-muted)]">
                  {item.kind === "url" && item.url
                    ? `${resolveUrlPresentation(item.url).providerLabel}`
                    : `${getKindLabel(item.kind)} (${formatBytes(item.sizeBytes)})`}
                  {!isEnabled ? " — Disembunyikan dari TV Wall" : ""}
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  {item.kind === "url" && (
                    <input
                      type="url"
                      value={item.url ?? ""}
                      onChange={(e) =>
                        onUpdateItem(item.id, { url: e.target.value })
                      }
                      onBlur={() => onCommitItemEdits?.()}
                      aria-label={`URL untuk ${item.name}`}
                      placeholder="https://..."
                      className="min-h-[36px] w-56 rounded border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 text-xs text-[var(--color-ink)]"
                    />
                  )}
                  <label className="flex items-center gap-1.5 text-xs text-[var(--color-ink-2)]">
                    <span>Durasi (dtk):</span>
                    <input
                      type="number"
                      min={0}
                      max={600}
                      value={item.durationSec ?? ""}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        onUpdateItem(item.id, {
                          durationSec: val > 0 ? val : undefined,
                        });
                      }}
                      onBlur={() => onCommitItemEdits?.()}
                      placeholder={`${settings.autoRotateSec || 15}`}
                      className="font-mono-num min-h-[36px] w-16 rounded border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 text-xs font-semibold text-[var(--color-ink)]"
                    />
                  </label>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
