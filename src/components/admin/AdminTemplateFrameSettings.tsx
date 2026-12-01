"use client";

import { useRef, useState } from "react";
import { Frame, Trash2, Upload } from "lucide-react";
import type {
  CustomFrameBlend,
  CustomFrameFit,
  CustomFrameKind,
  WallSettings,
  WallTemplatePreset,
} from "@/lib/types";

interface AdminTemplateFrameSettingsProps {
  settings: WallSettings;
  onSelectTemplate: (template: WallTemplatePreset) => void;
  onUploadFrame: (file: File, kind: CustomFrameKind) => Promise<void>;
  onRemoveFrame: () => Promise<void>;
  onUpdateFrameOptions: (patch: Partial<WallSettings>) => void;
}

const TEMPLATE_OPTIONS: {
  id: WallTemplatePreset;
  title: string;
  desc: string;
}[] = [
  {
    id: "official-frame",
    title: "Standar Resmi",
    desc: "Header penuh & stage bersih",
  },
  {
    id: "command-center",
    title: "Komando Siku",
    desc: "Bingkai sudut siku emas & cyan",
  },
  {
    id: "auditorium-gold",
    title: "Auditorium Emas",
    desc: "Bingkai ganda acara resmi",
  },
  {
    id: "studio-inset",
    title: "Studio Inset",
    desc: "Layar melayang ber-padding elegan",
  },
  {
    id: "kiosk-overlay",
    title: "Header Melayang",
    desc: "Media penuh 100% di belakang header",
  },
];

export function AdminTemplateFrameSettings({
  settings,
  onSelectTemplate,
  onUploadFrame,
  onRemoveFrame,
  onUpdateFrameOptions,
}: AdminTemplateFrameSettingsProps) {
  const frameInputRef = useRef<HTMLInputElement>(null);
  const [frameNotice, setFrameNotice] = useState<string | null>(null);

  const handleFileChange = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setFrameNotice(null);
    const file = files[0];
    const nameLower = file.name.toLowerCase();

    const isVideo =
      file.type.startsWith("video/") ||
      nameLower.endsWith(".mov") ||
      nameLower.endsWith(".webm");
    const isImage =
      file.type.startsWith("image/") ||
      nameLower.endsWith(".png") ||
      nameLower.endsWith(".webp") ||
      nameLower.endsWith(".svg");

    if (!isVideo && !isImage) {
      setFrameNotice(
        "Format frame wajib PNG, WebP, SVG, MOV, atau WebM."
      );
      return;
    }

    await onUploadFrame(file, isVideo ? "video" : "image");
    setFrameNotice(
      isVideo
        ? `Frame video "${file.name}" aktif. Jika latar video berwarna hitam, ubah Mode Campuran ke "Screen (Hilangkan Hitam)".`
        : `Frame gambar "${file.name}" aktif melapisi layar TV Wall.`
    );
  };

  return (
    <section className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[var(--color-ink)]">
            Template Tampilan & Custom Frame (PNG / MOV)
          </h2>
          <p className="mt-0.5 text-xs text-[var(--color-muted)]">
            Pilih template tata letak bawaan atau lapisi layar TV Wall dengan bingkai file PNG transparan / video MOV-WebM.
          </p>
        </div>
        <Frame className="h-5 w-5 shrink-0 text-[var(--color-accent)]" />
      </div>

      {/* 5 Pilihan Template */}
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {TEMPLATE_OPTIONS.map((tpl) => {
          const active = (settings.wallTemplate ?? "official-frame") === tpl.id;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelectTemplate(tpl.id)}
              className={`flex min-h-[54px] flex-col items-start justify-center rounded-lg border px-3 py-2 text-left transition-colors ${
                active
                  ? "border-[var(--color-accent)] bg-[var(--color-accent-wash)] text-[var(--color-ink)]"
                  : "border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:bg-[var(--color-paper-3)]"
              }`}
            >
              <span className="text-xs font-bold text-[var(--color-ink)]">
                {tpl.title}
              </span>
              <span className="text-[11px] text-[var(--color-muted)]">
                {tpl.desc}
              </span>
            </button>
          );
        })}
      </div>

      {/* Upload Frame PNG / MOV / WebM */}
      <div className="mt-4 rounded-lg border border-dashed border-[var(--color-rule)] bg-[var(--color-paper)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-[var(--color-ink)]">
              {settings.hasCustomFrame
                ? `Custom Frame Aktif (${settings.customFrameKind === "video" ? "Video MOV/WebM" : "Gambar PNG/SVG"})`
                : "Upload Frame Overlay (PNG / MOV / WebM)"}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--color-muted)]">
              PNG transparan/WebM VP9 langsung tembus; untuk video MOV berlatar hitam, pilih Blend Screen.
            </p>
          </div>
          <input
            ref={frameInputRef}
            type="file"
            accept="image/png,image/webp,image/svg+xml,.png,.webp,.svg,.mov,.webm,video/quicktime,video/webm"
            onChange={(e) => void handleFileChange(e.target.files)}
            className="sr-only"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => frameInputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3.5 text-xs font-semibold text-[var(--color-ink)] hover:bg-[var(--color-paper-3)]"
            >
              <Upload className="h-3.5 w-3.5" />
              {settings.hasCustomFrame ? "Ganti Frame" : "Pilih File Frame"}
            </button>
            {settings.hasCustomFrame && (
              <button
                type="button"
                onClick={() => {
                  setFrameNotice(null);
                  void onRemoveFrame();
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--color-rule)] px-3 text-xs font-semibold text-[var(--color-danger)] hover:bg-[var(--color-paper-2)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </button>
            )}
          </div>
        </div>

        {settings.hasCustomFrame && (
          <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[var(--color-rule)] pt-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="frame-fit-select"
                className="block text-[11px] font-semibold text-[var(--color-ink-2)]"
              >
                Posisi Frame
              </label>
              <select
                id="frame-fit-select"
                value={settings.customFrameFit ?? "fill"}
                onChange={(e) =>
                  onUpdateFrameOptions({
                    customFrameFit: e.target.value as CustomFrameFit,
                  })
                }
                className="mt-1 min-h-[40px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 text-xs font-medium text-[var(--color-ink)]"
              >
                <option value="fill">Pas Penuh 16:9</option>
                <option value="contain">Utuh (Contain)</option>
                <option value="cover">Potong Penuh (Cover)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="frame-blend-select"
                className="block text-[11px] font-semibold text-[var(--color-ink-2)]"
              >
                Mode Campuran
              </label>
              <select
                id="frame-blend-select"
                value={settings.customFrameBlend ?? "normal"}
                onChange={(e) =>
                  onUpdateFrameOptions({
                    customFrameBlend: e.target.value as CustomFrameBlend,
                  })
                }
                className="mt-1 min-h-[40px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 text-xs font-medium text-[var(--color-ink)]"
              >
                <option value="normal">Normal (Transparan)</option>
                <option value="screen">Screen (Hilangkan Hitam)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="frame-opacity-select"
                className="block text-[11px] font-semibold text-[var(--color-ink-2)]"
              >
                Ketebalan Frame
              </label>
              <select
                id="frame-opacity-select"
                value={settings.customFrameOpacity ?? 100}
                onChange={(e) =>
                  onUpdateFrameOptions({
                    customFrameOpacity: Number(e.target.value),
                  })
                }
                className="mt-1 min-h-[40px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 text-xs font-medium text-[var(--color-ink)]"
              >
                <option value={100}>100% (Penuh)</option>
                <option value={85}>85%</option>
                <option value={70}>70%</option>
                <option value={50}>50%</option>
              </select>
            </div>
          </div>
        )}

        {frameNotice && (
          <p className="mt-2.5 text-xs font-medium text-[var(--color-accent)]">
            {frameNotice}
          </p>
        )}
      </div>
    </section>
  );
}
