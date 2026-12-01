"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  FileText,
  Film,
  Globe,
  Image as ImageIcon,
  Maximize2,
  Monitor,
  Plus,
  Presentation,
  Settings,
  Trash2,
  Upload,
} from "lucide-react";
import { WallFrameShell } from "@/components/WallFrameShell";
import { useOrgLogo } from "@/hooks/useOrgLogo";
import { detectMediaKind, UrlInputSchema } from "@/lib/officeParsers";
import type { MediaKind, WallItem, WallSettings, WallState } from "@/lib/types";
import {
  deleteBinaryFile,
  formatBytes,
  getInitialWallState,
  getKindLabel,
  loadWallState,
  persistAndBroadcastState,
  saveBinaryFile,
  subscribeWallUpdates,
  updateSettingsPatch,
} from "@/lib/wallStore";

function MediaKindIcon({ kind }: { kind: MediaKind }) {
  const cls = "h-4 w-4 shrink-0 text-[var(--color-accent)]";
  switch (kind) {
    case "image":
      return <ImageIcon className={cls} />;
    case "video":
      return <Film className={cls} />;
    case "pdf":
    case "docx":
      return <FileText className={cls} />;
    case "xlsx":
      return <FileSpreadsheet className={cls} />;
    case "pptx":
      return <Presentation className={cls} />;
    case "url":
      return <Globe className={cls} />;
  }
}

export default function ControlPanelPage() {
  const [state, setState] = useState<WallState>(() => getInitialWallState());
  const [urlInput, setUrlInput] = useState<string>("");
  const [urlTitle, setUrlTitle] = useState<string>("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const previewWrapRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const sync = () => {
      void loadWallState().then((loaded) => setState(loaded));
    };
    sync();
    return subscribeWallUpdates(sync);
  }, []);

  const logoSrc = useOrgLogo(state.settings.hasCustomLogo);

  const visibleItems = useMemo(
    () => state.items.filter((it) => it.enabled !== false),
    [state.items]
  );

  const activeItem = useMemo(
    () =>
      visibleItems.find((it) => it.id === state.activeId) ??
      visibleItems[0] ??
      state.items[0] ??
      null,
    [visibleItems, state.items, state.activeId]
  );

  const commitState = async (next: WallState) => {
    setState(next);
    await persistAndBroadcastState(next);
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadNotice(null);

    const added: WallItem[] = [];
    const rejected: string[] = [];

    for (const file of Array.from(files)) {
      const kind = detectMediaKind(file);
      if (!kind) {
        rejected.push(file.name);
        continue;
      }
      const id = `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await saveBinaryFile(id, file);
      added.push({
        id,
        name: file.name,
        kind,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        enabled: true,
        createdAt: Date.now(),
      });
    }

    if (added.length > 0) {
      const next: WallState = {
        ...state,
        items: [...added, ...state.items],
        activeId: added[0].id,
      };
      await commitState(next);
      setUploadNotice(
        `${added.length} berkas siap dipratinjau dan disinkronkan ke layar TV Wall.`
      );
    }

    if (rejected.length > 0) {
      setUploadNotice(
        `Format belum didukung: ${rejected.join(", ")}. Gunakan MP4, WebM, PNG, JPG, PDF, DOCX, XLSX, atau PPTX.`
      );
    }
  };

  const handleAddUrl = async (e: React.FormEvent) => {
    e.preventDefault();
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

    const next: WallState = {
      ...state,
      items: [item, ...state.items],
      activeId: item.id,
    };
    await commitState(next);
    setUrlInput("");
    setUrlTitle("");
  };

  const handleSelectItem = async (id: string) => {
    await commitState({ ...state, activeId: id });
  };

  const handleRemoveItem = async (item: WallItem) => {
    if (!item.builtinPath && item.kind !== "url") {
      await deleteBinaryFile(item.id);
    }
    const remaining = state.items.filter((x) => x.id !== item.id);
    const nextActive =
      state.activeId === item.id ? (remaining[0]?.id ?? "") : state.activeId;
    await commitState({
      ...state,
      items: remaining,
      activeId: nextActive,
    });
  };

  const handleSettingChange = async (patch: Partial<WallSettings>) => {
    await commitState(updateSettingsPatch(state, patch));
  };

  const handlePreviewFullscreen = async () => {
    const el = previewWrapRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  const openTvWallWindow = () => {
    window.open(
      "/",
      "diskominfo-tv-wall",
      "popup=yes,width=1280,height=720"
    );
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
      {/* Official Pemkot & Diskominfo Top Header */}
      <header className="border-b border-[var(--color-rule)] bg-[var(--color-paper)]">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <div className="flex min-w-0 items-center gap-3.5">
            <img
              src={logoSrc}
              alt={`Lambang ${state.settings.orgSubtitle}`}
              className="h-11 w-11 shrink-0 object-contain"
            />
            <div className="flex min-w-0 flex-col">
              <span className="text-xs font-semibold text-[var(--color-accent)]">
                {state.settings.orgSubtitle}
              </span>
              <span className="truncate text-base font-bold leading-tight text-[var(--color-ink)] sm:text-lg">
                {state.settings.orgTitle}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 text-sm font-semibold text-[var(--color-ink)] transition-transform active:scale-[0.97] hover:bg-[var(--color-paper-3)] focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
            >
              <Settings className="h-4 w-4" />
              Admin Konten
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 text-sm font-semibold text-[var(--color-ink)] transition-transform active:scale-[0.97] hover:bg-[var(--color-paper-3)] focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
            >
              <Monitor className="h-4 w-4" />
              Tab TV Wall
            </Link>
            <button
              type="button"
              onClick={openTvWallWindow}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-[var(--color-accent)] px-5 text-sm font-semibold text-[var(--color-accent-ink)] transition-transform active:scale-[0.97] hover:opacity-95 focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
            >
              <Maximize2 className="h-4 w-4" />
              Buka Jendela TV Wall (HDMI)
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Operator Cockpit + Live 16:9 TV Wall Stage */}
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Rail: Media Upload, URL Input, Playlist & Frame Settings */}
          <section className="flex flex-col gap-5 lg:col-span-5">
            <div>
              <h1 className="text-2xl font-bold leading-tight text-[var(--color-ink)] sm:text-3xl">
                {state.settings.panelHeading}
              </h1>
              <p className="mt-1.5 text-sm text-[var(--color-ink-2)]">
                {state.settings.panelSubheading}
              </p>
            </div>

            {/* File Dropzone */}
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
              className={`rounded-xl border border-dashed p-5 transition-colors ${
                isDragging
                  ? "border-[var(--color-accent)] bg-[var(--color-accent-wash)]"
                  : "border-[var(--color-rule)] bg-[var(--color-paper-2)]"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,video/*,.pdf,.docx,.xlsx,.xls,.csv,.pptx"
                onChange={(e) => void handleFilesSelected(e.target.files)}
                className="sr-only"
              />
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[var(--color-ink)]">
                    Unggah Berkas Pratinjau
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                    MP4, WebM, PNG, JPG, PDF, DOCX, XLSX, PPTX (diproses lokal di perangkat)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 text-sm font-semibold text-[var(--color-ink)] transition-transform active:scale-[0.97] hover:bg-[var(--color-paper-3)]"
                >
                  <Upload className="h-4 w-4" />
                  Pilih Berkas
                </button>
              </div>
              {uploadNotice && (
                <p className="mt-3 text-xs font-medium text-[var(--color-accent)]">
                  {uploadNotice}
                </p>
              )}
            </div>

            {/* URL Input Form */}
            <form
              onSubmit={(e) => void handleAddUrl(e)}
              className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4"
            >
              <p className="text-sm font-bold text-[var(--color-ink)]">
                Tautan URL / Dasbor Web
              </p>
              <div className="mt-3 flex flex-col gap-2.5">
                <input
                  type="text"
                  value={urlTitle}
                  onChange={(e) => setUrlTitle(e.target.value)}
                  placeholder="Label singkat (opsional, mis. Portal Surabaya)"
                  className="min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-base text-[var(--color-ink)] sm:text-sm focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
                />
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => {
                      setUrlInput(e.target.value);
                      if (urlError) setUrlError(null);
                    }}
                    placeholder="https://www.youtube.com/watch?v=... atau https://..."
                    className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-base text-[var(--color-ink)] sm:text-sm focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 text-sm font-semibold text-[var(--color-ink)] transition-transform active:scale-[0.97] hover:bg-[var(--color-paper-3)]"
                  >
                    <Plus className="h-4 w-4" />
                    Tambah URL
                  </button>
                </div>
                <p className="text-xs text-[var(--color-muted)]">
                  Link YouTube, Vimeo, Google Drive/Slides, & media langsung otomatis ter-embed.
                </p>
                <div className="min-h-[1lh]">
                  {urlError && (
                    <p className="text-xs font-medium text-[var(--color-danger)]">
                      {urlError}
                    </p>
                  )}
                </div>
              </div>
            </form>

            {/* Queue / Active Sources */}
            <div className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[var(--color-ink)]">
                  Daftar Sumber Pratinjau ({visibleItems.length})
                </h2>
                <Link
                  href="/admin"
                  className="text-xs font-semibold text-[var(--color-accent)] hover:underline"
                >
                  Atur Urutan / Edit
                </Link>
              </div>
              <ul className="mt-3 flex max-h-[260px] flex-col gap-2 overflow-y-auto">
                {visibleItems.map((item) => {
                  const isActive = activeItem?.id === item.id;
                  return (
                    <li
                      key={item.id}
                      className={`flex items-center justify-between gap-2 rounded-lg border p-2 transition-colors ${
                        isActive
                          ? "border-[var(--color-accent)] bg-[var(--color-accent-wash)]"
                          : "border-[var(--color-rule)] bg-[var(--color-paper)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void handleSelectItem(item.id)}
                        className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2.5 px-2 text-left"
                      >
                        <MediaKindIcon kind={item.kind} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-[var(--color-ink)]">
                            {item.name}
                          </span>
                          <span className="font-mono-num block truncate text-xs text-[var(--color-muted)]">
                            {getKindLabel(item.kind)} ({formatBytes(item.sizeBytes)})
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRemoveItem(item)}
                        aria-label={`Hapus ${item.name}`}
                        className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-[var(--color-muted)] transition-colors hover:bg-[var(--color-paper-2)] hover:text-[var(--color-danger)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Frame & Display Controls */}
            <div className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4">
              <h2 className="text-sm font-bold text-[var(--color-ink)]">
                Pengaturan Bingkai & Layar TV
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-medium">
                  <span>Header Instansi</span>
                  <input
                    type="checkbox"
                    checked={state.settings.showHeader}
                    onChange={(e) =>
                      void handleSettingChange({ showHeader: e.target.checked })
                    }
                    className="h-4 w-4 accent-[var(--color-accent)]"
                  />
                </label>

                <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-medium">
                  <span>Jam WIB Langsung</span>
                  <input
                    type="checkbox"
                    checked={state.settings.showClock}
                    onChange={(e) =>
                      void handleSettingChange({ showClock: e.target.checked })
                    }
                    className="h-4 w-4 accent-[var(--color-accent)]"
                  />
                </label>

                <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-medium">
                  <span>Putar Ulang Video</span>
                  <input
                    type="checkbox"
                    checked={state.settings.videoLoop}
                    onChange={(e) =>
                      void handleSettingChange({ videoLoop: e.target.checked })
                    }
                    className="h-4 w-4 accent-[var(--color-accent)]"
                  />
                </label>

                <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-medium">
                  <span>Bisukan (Autoplay)</span>
                  <input
                    type="checkbox"
                    checked={state.settings.videoMuted}
                    onChange={(e) =>
                      void handleSettingChange({ videoMuted: e.target.checked })
                    }
                    className="h-4 w-4 accent-[var(--color-accent)]"
                  />
                </label>

                <div className="flex min-h-[44px] items-center justify-between rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-medium">
                  <span>Rasio Layar</span>
                  <select
                    value={state.settings.fitMode}
                    onChange={(e) =>
                      void handleSettingChange({
                        fitMode: e.target.value as "contain" | "cover",
                      })
                    }
                    className="rounded border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 py-1 text-xs font-semibold text-[var(--color-ink)]"
                  >
                    <option value="contain">Pas Utuh</option>
                    <option value="cover">Isi Penuh</option>
                  </select>
                </div>
              </div>

              <div className="mt-3">
                <label
                  htmlFor="ticker-input"
                  className="block text-xs font-semibold text-[var(--color-ink-2)]"
                >
                  Teks Berjalan Bawah (Opsional, kosongkan untuk sembunyikan)
                </label>
                <input
                  id="ticker-input"
                  type="text"
                  value={state.settings.tickerText}
                  onChange={(e) =>
                    void handleSettingChange({ tickerText: e.target.value })
                  }
                  placeholder="Contoh: Selamat Datang di Ruang Rapat Dinas Komunikasi dan Informatika Kota Surabaya"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-base text-[var(--color-ink)] sm:text-sm focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
                />
              </div>
            </div>
          </section>

          {/* Right Stage: Live 16:9 TV Wall Frame Preview */}
          <section className="flex flex-col gap-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--color-ink)]">
                  Pratinjau Langsung Layar 16:9 Landscape
                </h2>
                <p className="text-xs text-[var(--color-muted)]">
                  Tampilan ini sinkron otomatis dengan layar utama TV Wall (/) pada kabel HDMI extend
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handlePreviewFullscreen()}
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 text-xs font-semibold text-[var(--color-ink)] transition-transform active:scale-[0.97] hover:bg-[var(--color-paper-3)]"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Fullscreen Langsung
              </button>
            </div>

            <div ref={previewWrapRef} className="w-full">
              <WallFrameShell
                activeItem={activeItem}
                settings={state.settings}
                compact
              />
            </div>

            <div className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4 text-xs leading-relaxed text-[var(--color-ink-2)]">
              <strong className="text-[var(--color-ink)]">
                Panduan 2 Layar (Laptop + Monitor TV HDMI Extend):
              </strong>{" "}
              Klik <strong>Buka Jendela TV Wall (HDMI)</strong> di kanan atas, geser jendela baru ke layar TV/monitor landscape, lalu tekan <strong>F11</strong>. Setiap file atau tautan yang Anda pilih di panel kiri langsung tampil seketika di layar TV.
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-[var(--color-rule)] py-5">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-4 text-xs text-[var(--color-muted)] sm:px-8">
          <span>{state.settings.footerText}</span>
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="font-semibold text-[var(--color-ink-2)] hover:underline"
            >
              Admin Konten
            </Link>
            <Link
              href="/"
              className="font-semibold text-[var(--color-ink-2)] hover:underline"
            >
              Mode Layar TV Wall 16:9
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
