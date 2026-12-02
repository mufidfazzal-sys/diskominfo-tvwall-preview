"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Cloud,
  CloudOff,
  Lock,
  Maximize2,
  Monitor,
  RotateCcw,
  Save,
  Upload,
} from "lucide-react";
import { AdminPlaylistManager } from "@/components/admin/AdminPlaylistManager";
import { AdminPreviewBox } from "@/components/admin/AdminPreviewBox";
import { AdminTemplateFrameSettings } from "@/components/admin/AdminTemplateFrameSettings";
import { AdminTickerSettings } from "@/components/admin/AdminTickerSettings";
import { useOrgLogo } from "@/hooks/useOrgLogo";
import {
  CUSTOM_FRAME_ID,
  CUSTOM_LOGO_ID,
  DEFAULT_SETTINGS,
  STARTER_ITEMS,
  type CustomFrameKind,
  type HeaderSizePreset,
  type WallAccentPreset,
  type WallItem,
  type WallSettings,
  type WallState,
  type WallTemplatePreset,
} from "@/lib/types";
import {
  deleteBinaryFile,
  fetchRemoteWallState,
  getInitialWallState,
  loadWallState,
  persistAndBroadcastState,
  saveBinaryFile,
  saveLocalStateSnapshot,
  uploadMediaToCloud,
  verifyAdminPinRemote,
  type CloudCapabilitiesSnapshot,
} from "@/lib/wallStore";

export default function AdminContentPage() {
  const [state, setState] = useState<WallState>(() => getInitialWallState());
  const [loaded, setLoaded] = useState<boolean>(false);
  const [unlocked, setUnlocked] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState<string>("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [newPin, setNewPin] = useState<string>(DEFAULT_SETTINGS.adminPin);
  const [logoRevision, setLogoRevision] = useState<number>(0);
  const [frameRevision, setFrameRevision] = useState<number>(0);
  const [previewId, setPreviewId] = useState<string>("");
  const [transitionKey, setTransitionKey] = useState<number>(0);
  const [saveNotice, setSaveNotice] = useState<{
    ok: boolean;
    text: string;
    ts: number;
  } | null>(null);
  const [pinConfigError, setPinConfigError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isUnlocking, setIsUnlocking] = useState<boolean>(false);
  const [capabilities, setCapabilities] =
    useState<CloudCapabilitiesSnapshot | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const sessionPinRef = useRef<string>("");
  const stateRef = useRef<WallState>(state);
  stateRef.current = state;

  useEffect(() => {
    if (!saveNotice) return;
    const timer = window.setTimeout(() => {
      setSaveNotice((curr) => (curr && curr.ts === saveNotice.ts ? null : curr));
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [saveNotice]);

  useEffect(() => {
    let active = true;
    const boot = async () => {
      const local = await loadWallState();
      if (!active) return;
      stateRef.current = local;
      setState(local);
      setPreviewId(local.activeId || local.items[0]?.id || "");
      setNewPin(local.settings.adminPin || DEFAULT_SETTINGS.adminPin);

      const remote = await fetchRemoteWallState(true);
      if (!active) return;
      if (remote) {
        setCapabilities(remote.capabilities);
        if (
          remote.capabilities.storageMode !== "unconfigured" &&
          remote.state.updatedAt > 0 &&
          remote.state.updatedAt >= local.updatedAt
        ) {
          const merged: WallState = {
            ...remote.state,
            settings: {
              ...remote.state.settings,
              adminPin:
                local.settings.adminPin || DEFAULT_SETTINGS.adminPin,
            },
          };
          stateRef.current = merged;
          setState(merged);
          setPreviewId(merged.activeId || merged.items[0]?.id || "");
          void saveLocalStateSnapshot(merged);
        }
      }

      setUnlocked(false);
      setLoaded(true);
    };

    void boot();
    return () => {
      active = false;
    };
  }, []);

  const logoSrc = useOrgLogo(
    state.settings.hasCustomLogo,
    logoRevision,
    state.settings.customLogoUrl
  );

  const previewItem = useMemo(
    () =>
      state.items.find((it) => it.id === previewId) ??
      state.items.find((it) => it.id === state.activeId) ??
      state.items[0] ??
      null,
    [state.items, previewId, state.activeId]
  );

  const notify = (ok: boolean, text: string) => {
    setSaveNotice({ ok, text, ts: Date.now() });
  };

  const commitAndNotify = async (next: WallState, msg: string) => {
    stateRef.current = next;
    setState(next);
    const res = await persistAndBroadcastState(next, sessionPinRef.current);
    if (res.capabilities) {
      setCapabilities(res.capabilities);
    }
    if (!res.ok) {
      notify(false, res.error ?? "Gagal menyimpan ke penyimpanan browser.");
      return false;
    }
    notify(
      true,
      res.cloudSynced ? `${msg} (Tersinkron ke Smart TV)` : msg
    );
    return true;
  };

  const updateSettingsLocal = (patch: Partial<WallSettings>) => {
    const next: WallState = {
      ...stateRef.current,
      settings: { ...stateRef.current.settings, ...patch },
    };
    stateRef.current = next;
    setState(next);
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUnlocking) return;
    const candidate = pinInput.trim();
    if (!candidate) {
      setPinError("Masukkan password admin terlebih dahulu.");
      return;
    }
    setIsUnlocking(true);
    try {
      const authRes = await verifyAdminPinRemote(candidate);
      if (authRes.capabilities) {
        setCapabilities(authRes.capabilities);
      }
      if (authRes.ok) {
        sessionPinRef.current = candidate;
        setNewPin(candidate);
        setUnlocked(true);
        setPinError(null);
        setPinInput("");
      } else {
        setPinError(authRes.error ?? "Password Admin tidak sesuai.");
      }
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleSaveIdentityAndCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const trimmedPin = newPin.trim();
    if (trimmedPin.length < 4 || trimmedPin.length > 24) {
      const errText =
        "Password Admin wajib diisi minimal 4 karakter (maksimal 24 karakter).";
      setPinConfigError(errText);
      notify(false, errText);
      return;
    }
    setPinConfigError(null);
    setIsSaving(true);
    try {
      const latest = stateRef.current;
      const next: WallState = {
        ...latest,
        settings: {
          ...latest.settings,
          adminPin: trimmedPin,
        },
      };
      const ok = await commitAndNotify(
        next,
        "Perubahan konten, tampilan, ticker, & password tersimpan."
      );
      if (ok) {
        sessionPinRef.current = trimmedPin;
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith("image/")) {
      notify(false, "Logo wajib berformat gambar (SVG, PNG, JPG, atau WebP).");
      return;
    }
    try {
      await saveBinaryFile(CUSTOM_LOGO_ID, file);
      const cloudRes = await uploadMediaToCloud(file, sessionPinRef.current);
      setLogoRevision((r) => r + 1);
      const latest = stateRef.current;
      await commitAndNotify(
        {
          ...latest,
          settings: {
            ...latest.settings,
            hasCustomLogo: true,
            customLogoUrl: cloudRes.url,
          },
        },
        cloudRes.url
          ? "Logo header kustom diperbarui & terunggah ke Cloud."
          : "Logo tersimpan lokal (tambahkan Vercel Blob agar logo tampil di Smart TV)."
      );
    } catch {
      notify(false, "Gagal menyimpan file logo ke penyimpanan browser.");
    }
  };

  const handleResetLogo = async () => {
    try {
      await deleteBinaryFile(CUSTOM_LOGO_ID);
    } catch {
      // Ignore cleanup error
    }
    setLogoRevision((r) => r + 1);
    await commitAndNotify(
      {
        ...stateRef.current,
        settings: {
          ...stateRef.current.settings,
          hasCustomLogo: false,
          customLogoUrl: undefined,
        },
      },
      "Logo dikembalikan ke Lambang Pemkot Surabaya bawaan."
    );
  };

  const handleUploadFrame = async (file: File, kind: CustomFrameKind) => {
    try {
      await saveBinaryFile(CUSTOM_FRAME_ID, file);
      const cloudRes = await uploadMediaToCloud(file, sessionPinRef.current);
      setFrameRevision((r) => r + 1);
      const latest = stateRef.current;
      await commitAndNotify(
        {
          ...latest,
          settings: {
            ...latest.settings,
            hasCustomFrame: true,
            customFrameKind: kind,
            customFrameUrl: cloudRes.url,
          },
        },
        cloudRes.url
          ? `Custom frame "${file.name}" diterapkan & terunggah ke Cloud.`
          : `Custom frame "${file.name}" tersimpan lokal (tambah Vercel Blob untuk sinkron ke TV).`
      );
    } catch {
      notify(false, "Gagal menyimpan file custom frame ke penyimpanan browser.");
    }
  };

  const handleRemoveFrame = async () => {
    try {
      await deleteBinaryFile(CUSTOM_FRAME_ID);
    } catch {
      // Ignore cleanup error
    }
    setFrameRevision((r) => r + 1);
    const latest = stateRef.current;
    await commitAndNotify(
      {
        ...latest,
        settings: {
          ...latest.settings,
          hasCustomFrame: false,
          customFrameUrl: undefined,
        },
      },
      "Custom frame dihapus dari layar TV Wall."
    );
  };

  const handleSelectTemplate = async (wallTemplate: WallTemplatePreset) => {
    const latest = stateRef.current;
    await commitAndNotify(
      {
        ...latest,
        settings: { ...latest.settings, wallTemplate },
      },
      "Template tampilan TV Wall diperbarui."
    );
  };

  const handleSelectPreview = (id: string) => {
    setPreviewId(id);
    setTransitionKey((k) => k + 1);
  };

  const handlePushToWall = async (id: string) => {
    setPreviewId(id);
    setTransitionKey((k) => k + 1);
    await commitAndNotify(
      { ...stateRef.current, activeId: id },
      "Konten aktif diperbarui & langsung tayang di layar TV Wall."
    );
  };

  const handleAddItems = async (added: WallItem[]) => {
    const latest = stateRef.current;
    const next: WallState = {
      ...latest,
      items: [...added, ...latest.items],
      activeId: added[0].id,
    };
    setPreviewId(added[0].id);
    setTransitionKey((k) => k + 1);
    await commitAndNotify(
      next,
      `${added.length} konten baru ditambahkan & siap dipratinjau.`
    );
  };

  const handleUpdateItem = (id: string, patch: Partial<WallItem>) => {
    const latest = stateRef.current;
    const next: WallState = {
      ...latest,
      items: latest.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    };
    stateRef.current = next;
    setState(next);
  };

  const handleCommitItemEdits = async () => {
    await commitAndNotify(
      stateRef.current,
      "Perubahan item daftar tayang tersimpan."
    );
  };

  const handleMoveItem = async (idx: number, dir: -1 | 1) => {
    const latest = stateRef.current;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= latest.items.length) return;
    const copy = [...latest.items];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    await commitAndNotify(
      { ...latest, items: copy },
      "Urutan daftar tayang berhasil diperbarui."
    );
  };

  const handleToggleItem = async (item: WallItem) => {
    const latest = stateRef.current;
    const nextEnabled = item.enabled === false;
    const nextItems = latest.items.map((it) =>
      it.id === item.id ? { ...it, enabled: nextEnabled } : it
    );
    await commitAndNotify(
      { ...latest, items: nextItems },
      nextEnabled
        ? `Konten "${item.name}" diaktifkan di TV Wall.`
        : `Konten "${item.name}" disembunyikan dari rotasi TV Wall.`
    );
  };

  const handleDeleteItem = async (item: WallItem) => {
    if (!item.builtinPath && item.kind !== "url") {
      try {
        await deleteBinaryFile(item.id);
      } catch {
        // Ignore binary cleanup error
      }
    }
    const latest = stateRef.current;
    const nextItems = latest.items.filter((it) => it.id !== item.id);
    const nextActive =
      latest.activeId === item.id ? (nextItems[0]?.id ?? "") : latest.activeId;
    if (previewId === item.id) {
      setPreviewId(nextActive);
    }
    await commitAndNotify(
      { ...latest, items: nextItems, activeId: nextActive },
      `Konten "${item.name}" dihapus dari daftar.`
    );
  };

  const handleChangeDisplaySettings = async (patch: Partial<WallSettings>) => {
    const latest = stateRef.current;
    const next: WallState = {
      ...latest,
      settings: { ...latest.settings, ...patch },
    };
    setTransitionKey((k) => k + 1);
    await commitAndNotify(
      next,
      "Pengaturan mode tayang & efek transisi langsung diperbarui."
    );
  };

  const handleResetAll = async () => {
    try {
      await deleteBinaryFile(CUSTOM_LOGO_ID);
      await deleteBinaryFile(CUSTOM_FRAME_ID);
    } catch {
      // Ignore cleanup error
    }
    setLogoRevision((r) => r + 1);
    setFrameRevision((r) => r + 1);
    setNewPin(DEFAULT_SETTINGS.adminPin);
    setPinConfigError(null);
    setPreviewId(STARTER_ITEMS[0].id);
    await commitAndNotify(
      {
        items: STARTER_ITEMS,
        activeId: STARTER_ITEMS[0].id,
        settings: DEFAULT_SETTINGS,
        updatedAt: Date.now(),
      },
      "Seluruh teks, logo, dan daftar bawaan dikembalikan ke pengaturan awal Diskominfo Surabaya."
    );
  };

  if (!loaded) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--color-paper)] p-6 text-sm text-[var(--color-muted)]">
        Memeriksa akses admin...
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--color-paper)] p-6 text-[var(--color-ink)]">
        <form
          onSubmit={(e) => void handleUnlock(e)}
          className="w-full max-w-md rounded-2xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-6 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <img
              src={logoSrc}
              alt="Lambang Pemerintah Kota Surabaya"
              className="h-10 w-10 object-contain"
            />
            <div>
              <p className="text-xs font-semibold text-[var(--color-accent)]">
                Admin Pengelola Konten
              </p>
              <h1 className="text-lg font-bold text-[var(--color-ink)]">
                Masukkan Password Admin
              </h1>
            </div>
          </div>

          <div className="mt-5">
            <input
              type="password"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                if (pinError) setPinError(null);
              }}
              placeholder="Masukkan password admin"
              className="min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-base text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
              autoFocus
            />
            <div className="mt-1.5 min-h-[1lh]">
              {pinError && (
                <p className="text-xs font-medium text-[var(--color-danger)]">
                  {pinError}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[var(--color-ink-2)] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Layar TV Wall
            </Link>
            <button
              type="submit"
              disabled={isUnlocking}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-[var(--color-accent)] px-5 text-sm font-semibold text-[var(--color-accent-ink)] transition-transform active:scale-[0.97] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {isUnlocking ? "Memeriksa..." : "Masuk Admin"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  const openTvWallWindow = () => {
    window.open(
      "/",
      "diskominfo-tv-wall",
      "popup=yes,width=1280,height=720"
    );
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
      <header className="border-b border-[var(--color-rule)] bg-[var(--color-paper)]">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <div className="flex min-w-0 items-center gap-3.5">
            <img
              src={logoSrc}
              alt={`Lambang ${state.settings.orgSubtitle}`}
              className="h-11 w-11 shrink-0 object-contain"
            />
            <div className="flex min-w-0 flex-col">
              <span className="text-xs font-semibold text-[var(--color-accent)]">
                Panel Kendali & Editor Konten
              </span>
              <span className="truncate text-base font-bold text-[var(--color-ink)] sm:text-lg">
                {state.settings.orgTitle}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setUnlocked(false)}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 text-sm font-semibold text-[var(--color-ink)] hover:bg-[var(--color-paper-3)]"
            >
              <Lock className="h-4 w-4" />
              Kunci
            </button>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 text-sm font-semibold text-[var(--color-ink)] hover:bg-[var(--color-paper-3)]"
            >
              <Monitor className="h-4 w-4" />
              Tab TV Wall
            </Link>
            <button
              type="button"
              onClick={openTvWallWindow}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-[var(--color-accent)] px-5 text-sm font-semibold text-[var(--color-accent-ink)] transition-transform active:scale-[0.97]"
            >
              <Maximize2 className="h-4 w-4" />
              Buka Jendela TV Wall (HDMI)
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-ink)] sm:text-3xl">
              {state.settings.panelHeading}
            </h1>
            <p className="mt-1 text-sm text-[var(--color-ink-2)]">
              {state.settings.panelSubheading}
            </p>
          </div>
          {saveNotice && (
            <div
              role="status"
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold ${
                saveNotice.ok
                  ? "border-[var(--color-accent)] bg-[var(--color-accent-wash)] text-[var(--color-accent)]"
                  : "border-[var(--color-danger)] bg-[var(--color-paper-2)] text-[var(--color-danger)]"
              }`}
            >
              {saveNotice.ok ? (
                <Check className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{saveNotice.text}</span>
            </div>
          )}
        </div>

        {capabilities && (
          <div
            className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
              capabilities.storageMode === "unconfigured"
                ? "border-[var(--color-danger)] bg-[var(--color-paper-2)] text-[var(--color-danger)]"
                : "border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)]"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {capabilities.storageMode === "unconfigured" ? (
                <CloudOff className="h-4 w-4 shrink-0" />
              ) : (
                <Cloud className="h-4 w-4 shrink-0 text-[var(--color-accent)]" />
              )}
              <span className="font-semibold">
                {capabilities.storageMode === "upstash-redis"
                  ? capabilities.blobConfigured
                    ? "Sinkronisasi Cloud Aktif (Upstash Redis + Vercel Blob) · Perubahan dari HP/Laptop otomatis tampil di Smart TV LG (±4 detik)."
                    : "Sinkronisasi Cloud Aktif (Upstash Redis) · Pengaturan, skala, ticker, & Link YouTube/URL langsung sinkron ke Smart TV LG. Tambahkan Vercel Blob di Storage jika ingin upload video/gambar lokal."
                  : capabilities.storageMode === "vercel-blob"
                    ? "Sinkronisasi Cloud Aktif (Vercel Blob · Singapura) · Pengaturan, skala, ticker, Link YouTube/URL, & unggahan berkas langsung sinkron ke Smart TV LG (±4 detik)."
                    : capabilities.storageMode === "local-file"
                      ? "Sinkronisasi Server Lokal Aktif · Semua perangkat dalam satu Wi-Fi/jaringan lokal otomatis sinkron."
                      : "Cloud Storage Belum Terhubung di Vercel: Hubungkan Vercel Blob atau Upstash Redis di Dashboard Vercel -> Storage agar edit di Laptop/HP tampil di Smart TV LG."}
              </span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Identitas, Logo, Tampilan Bingkai, Teks Web */}
          <form
            noValidate
            onSubmit={(e) => void handleSaveIdentityAndCopy(e)}
            className="flex flex-col gap-6 lg:col-span-5"
          >
            <section className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-5">
              <h2 className="text-base font-bold text-[var(--color-ink)]">
                Identitas Header & Bingkai TV Wall
              </h2>

              <div className="mt-4 flex flex-wrap items-center gap-4 rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] p-3.5">
                <img
                  src={logoSrc}
                  alt="Pratinjau Logo Header"
                  className="h-14 w-14 shrink-0 rounded border border-[var(--color-rule)] bg-white object-contain p-1"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--color-ink)]">
                    {state.settings.hasCustomLogo
                      ? "Logo Kustom Aktif"
                      : "Logo Pemkot Surabaya Bawaan"}
                  </p>
                  <p className="text-xs text-[var(--color-muted)]">
                    Format SVG, PNG, JPG, atau WebP
                  </p>
                </div>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleLogoUpload(e.target.files)}
                  className="sr-only"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3.5 text-xs font-semibold text-[var(--color-ink)] hover:bg-[var(--color-paper-3)]"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Ganti Logo
                  </button>
                  {state.settings.hasCustomLogo && (
                    <button
                      type="button"
                      onClick={() => void handleResetLogo()}
                      className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--color-rule)] px-3.5 text-xs font-semibold text-[var(--color-ink-2)] hover:bg-[var(--color-paper-3)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Default
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
                    Nama Instansi (Baris Utama Header)
                  </label>
                  <input
                    type="text"
                    value={state.settings.orgTitle}
                    onChange={(e) =>
                      updateSettingsLocal({ orgTitle: e.target.value })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
                    Sub-judul Instansi (Pemerintah Daerah)
                  </label>
                  <input
                    type="text"
                    value={state.settings.orgSubtitle}
                    onChange={(e) =>
                      updateSettingsLocal({ orgSubtitle: e.target.value })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
                      Warna Header Bingkai TV
                    </label>
                    <select
                      value={state.settings.wallAccentPreset}
                      onChange={(e) =>
                        updateSettingsLocal({
                          wallAccentPreset: e.target.value as WallAccentPreset,
                        })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-medium text-[var(--color-ink)]"
                    >
                      <option value="midnight">Midnight Gelap</option>
                      <option value="pemkot-blue">Biru Pemkot</option>
                      <option value="emerald">Hijau Balai Kota</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="header-size-select"
                      className="block text-xs font-semibold text-[var(--color-ink-2)]"
                    >
                      Ukuran Header TV Wall
                    </label>
                    <select
                      id="header-size-select"
                      value={state.settings.headerSize ?? "normal"}
                      onChange={(e) =>
                        updateSettingsLocal({
                          headerSize: e.target.value as HeaderSizePreset,
                        })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-medium text-[var(--color-ink)]"
                    >
                      <option value="compact">Kecil (Ringkas)</option>
                      <option value="normal">Sedang (Standar)</option>
                      <option value="large">Besar (TV Jauh)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
                    Rasio Tampil Media
                  </label>
                  <select
                    value={state.settings.fitMode}
                    onChange={(e) =>
                      updateSettingsLocal({
                        fitMode: e.target.value as "contain" | "cover",
                      })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-medium text-[var(--color-ink)]"
                  >
                    <option value="contain">Pas Utuh (Tanpa Terpotong)</option>
                    <option value="cover">Isi Penuh (Full Layar)</option>
                  </select>
                </div>

                <div className="rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="display-scale-range"
                      className="text-xs font-semibold text-[var(--color-ink-2)]"
                    >
                      Besar / Kecil Tampilan di Layar
                    </label>
                    <span className="font-mono-num rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 py-0.5 text-xs font-bold text-[var(--color-accent)]">
                      {state.settings.displayScalePct ?? 100}%
                    </span>
                  </div>
                  <input
                    id="display-scale-range"
                    type="range"
                    min={70}
                    max={125}
                    step={1}
                    value={state.settings.displayScalePct ?? 100}
                    onChange={(e) =>
                      updateSettingsLocal({
                        displayScalePct: Number(e.target.value),
                      })
                    }
                    onMouseUp={(e) =>
                      void handleChangeDisplaySettings({
                        displayScalePct: Number(
                          (e.target as HTMLInputElement).value
                        ),
                      })
                    }
                    onTouchEnd={(e) =>
                      void handleChangeDisplaySettings({
                        displayScalePct: Number(
                          (e.target as HTMLInputElement).value
                        ),
                      })
                    }
                    className="mt-2.5 h-2 w-full cursor-pointer accent-[var(--color-accent)]"
                  />
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {[
                      { val: 85, label: "85% Kecil" },
                      { val: 95, label: "95% Aman TV" },
                      { val: 100, label: "100% Normal" },
                      { val: 115, label: "115% Besar" },
                    ].map((preset) => {
                      const active =
                        (state.settings.displayScalePct ?? 100) === preset.val;
                      return (
                        <button
                          key={preset.val}
                          type="button"
                          onClick={() =>
                            void handleChangeDisplaySettings({
                              displayScalePct: preset.val,
                            })
                          }
                          className={`min-h-[36px] whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition-colors ${
                            active
                              ? "border-[var(--color-accent)] bg-[var(--color-accent-wash)] text-[var(--color-accent)]"
                              : "border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)] hover:bg-[var(--color-paper-3)]"
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-[var(--color-muted)]">
                    Perkecil (&lt;100%) jika tepi Smart TV terpotong, atau perbesar (&gt;100%) agar tampilan di layar besar lebih jelas.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-xs font-semibold text-[var(--color-ink)]">
                    <span>Tampilkan Header</span>
                    <input
                      type="checkbox"
                      checked={state.settings.showHeader}
                      onChange={(e) =>
                        updateSettingsLocal({ showHeader: e.target.checked })
                      }
                      className="h-4 w-4 accent-[var(--color-accent)]"
                    />
                  </label>
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-xs font-semibold text-[var(--color-ink)]">
                    <span>Tampilkan Jam WIB</span>
                    <input
                      type="checkbox"
                      checked={state.settings.showClock}
                      onChange={(e) =>
                        updateSettingsLocal({ showClock: e.target.checked })
                      }
                      className="h-4 w-4 accent-[var(--color-accent)]"
                    />
                  </label>
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-xs font-semibold text-[var(--color-ink)]">
                    <span>Putar Ulang Video</span>
                    <input
                      type="checkbox"
                      checked={state.settings.videoLoop}
                      onChange={(e) =>
                        updateSettingsLocal({ videoLoop: e.target.checked })
                      }
                      className="h-4 w-4 accent-[var(--color-accent)]"
                    />
                  </label>
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-xs font-semibold text-[var(--color-ink)]">
                    <span>Bisukan (Autoplay YouTube)</span>
                    <input
                      type="checkbox"
                      checked={state.settings.videoMuted}
                      onChange={(e) =>
                        updateSettingsLocal({ videoMuted: e.target.checked })
                      }
                      className="h-4 w-4 accent-[var(--color-accent)]"
                    />
                  </label>
                </div>
              </div>
            </section>

            <AdminTickerSettings
              settings={state.settings}
              onUpdate={updateSettingsLocal}
            />

            <AdminTemplateFrameSettings
              settings={state.settings}
              onSelectTemplate={(tpl) => void handleSelectTemplate(tpl)}
              onUploadFrame={handleUploadFrame}
              onRemoveFrame={handleRemoveFrame}
              onUpdateFrameOptions={(patch) =>
                void handleChangeDisplaySettings(patch)
              }
            />

            <section className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-5">
              <h2 className="text-base font-bold text-[var(--color-ink)]">
                Teks Halaman Admin & Keamanan Lokal
              </h2>
              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
                    Judul Halaman Admin
                  </label>
                  <input
                    type="text"
                    value={state.settings.panelHeading}
                    onChange={(e) =>
                      updateSettingsLocal({ panelHeading: e.target.value })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
                    Deskripsi Singkat Halaman Admin
                  </label>
                  <textarea
                    rows={2}
                    value={state.settings.panelSubheading}
                    onChange={(e) =>
                      updateSettingsLocal({ panelSubheading: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] p-3 text-sm text-[var(--color-ink)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
                    Teks Footer Bawah
                  </label>
                  <input
                    type="text"
                    value={state.settings.footerText}
                    onChange={(e) =>
                      updateSettingsLocal({ footerText: e.target.value })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
                    Password Halaman Admin (4-24 karakter)
                  </label>
                  <input
                    type="password"
                    value={newPin}
                    onChange={(e) => {
                      setNewPin(e.target.value);
                      if (pinConfigError) setPinConfigError(null);
                    }}
                    placeholder="Minimal 4 karakter"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)]"
                  />
                  {pinConfigError && (
                    <p className="mt-1 text-xs font-medium text-[var(--color-danger)]">
                      {pinConfigError}
                    </p>
                  )}
                </div>
              </div>

              {saveNotice && (
                <div
                  role="status"
                  className={`mt-4 flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold ${
                    saveNotice.ok
                      ? "border-[var(--color-accent)] bg-[var(--color-accent-wash)] text-[var(--color-accent)]"
                      : "border-[var(--color-danger)] bg-[var(--color-paper)] text-[var(--color-danger)]"
                  }`}
                >
                  {saveNotice.ok ? (
                    <Check className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{saveNotice.text}</span>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => void handleResetAll()}
                  className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 text-xs font-semibold text-[var(--color-ink-2)] hover:bg-[var(--color-paper-3)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Bawaan
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-[var(--color-accent)] px-6 text-sm font-semibold text-[var(--color-accent-ink)] transition-transform active:scale-[0.97] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </section>
          </form>

          {/* Right Column: Live 16:9 Preview + Mode Slide Show / Still / Transisi + Editor Playlist */}
          <div className="flex flex-col gap-6 lg:col-span-7">
            <AdminPreviewBox
              items={state.items}
              previewItem={previewItem}
              liveActiveId={state.activeId}
              settings={state.settings}
              transitionKey={transitionKey}
              frameRevision={frameRevision}
              onSelectPreview={handleSelectPreview}
              onPushToWall={(id) => void handlePushToWall(id)}
              onReplayTransition={() => setTransitionKey((k) => k + 1)}
            />

            <AdminPlaylistManager
              items={state.items}
              previewId={previewItem?.id ?? ""}
              liveActiveId={state.activeId}
              settings={state.settings}
              onSelectPreview={handleSelectPreview}
              onPushToWall={(id) => void handlePushToWall(id)}
              onAddItems={(added) => void handleAddItems(added)}
              onUpdateItem={handleUpdateItem}
              onCommitItemEdits={() => void handleCommitItemEdits()}
              onMoveItem={(idx, dir) => void handleMoveItem(idx, dir)}
              onToggleItem={(item) => void handleToggleItem(item)}
              onDeleteItem={(item) => void handleDeleteItem(item)}
              onChangeDisplaySettings={(patch) =>
                void handleChangeDisplaySettings(patch)
              }
              onUploadCloudFile={(file) =>
                uploadMediaToCloud(file, sessionPinRef.current)
              }
            />
          </div>
        </div>
      </main>

      {saveNotice && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold shadow-lg ${
            saveNotice.ok
              ? "border-[var(--color-accent)] bg-[var(--color-accent-wash)] text-[var(--color-accent)]"
              : "border-[var(--color-danger)] bg-[var(--color-paper)] text-[var(--color-danger)]"
          }`}
        >
          {saveNotice.ok ? (
            <Check className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{saveNotice.text}</span>
        </div>
      )}

      <footer className="border-t border-[var(--color-rule)] py-5">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-4 text-xs text-[var(--color-muted)] sm:px-8">
          <span>{state.settings.footerText}</span>
          <Link
            href="/"
            className="font-semibold text-[var(--color-ink-2)] hover:underline"
          >
            Lihat Layar TV Wall
          </Link>
        </div>
      </footer>
    </div>
  );
}
