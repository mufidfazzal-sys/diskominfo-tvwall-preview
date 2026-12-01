"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Lock,
  Monitor,
  RotateCcw,
  Save,
  Upload,
} from "lucide-react";
import { AdminPlaylistManager } from "@/components/admin/AdminPlaylistManager";
import { AdminPreviewBox } from "@/components/admin/AdminPreviewBox";
import { useOrgLogo } from "@/hooks/useOrgLogo";
import {
  CUSTOM_LOGO_ID,
  DEFAULT_SETTINGS,
  STARTER_ITEMS,
  type WallAccentPreset,
  type WallItem,
  type WallSettings,
  type WallState,
} from "@/lib/types";
import {
  deleteBinaryFile,
  getInitialWallState,
  loadWallState,
  persistAndBroadcastState,
  saveBinaryFile,
} from "@/lib/wallStore";

export default function AdminContentPage() {
  const [state, setState] = useState<WallState>(() => getInitialWallState());
  const [loaded, setLoaded] = useState<boolean>(false);
  const [unlocked, setUnlocked] = useState<boolean>(true);
  const [pinInput, setPinInput] = useState<string>("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [newPin, setNewPin] = useState<string>("");
  const [logoRevision, setLogoRevision] = useState<number>(0);
  const [previewId, setPreviewId] = useState<string>("");
  const [transitionKey, setTransitionKey] = useState<number>(0);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const stateRef = useRef<WallState>(state);
  stateRef.current = state;

  useEffect(() => {
    void loadWallState().then((s) => {
      stateRef.current = s;
      setState(s);
      setPreviewId(s.activeId || s.items[0]?.id || "");
      setNewPin(s.settings.adminPin || "");
      setUnlocked(!s.settings.adminPin);
      setLoaded(true);
    });
  }, []);

  const logoSrc = useOrgLogo(state.settings.hasCustomLogo, logoRevision);

  const previewItem = useMemo(
    () =>
      state.items.find((it) => it.id === previewId) ??
      state.items.find((it) => it.id === state.activeId) ??
      state.items[0] ??
      null,
    [state.items, previewId, state.activeId]
  );

  const commitAndNotify = async (next: WallState, msg: string) => {
    stateRef.current = next;
    setState(next);
    await persistAndBroadcastState(next);
    setSaveMessage(msg);
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === state.settings.adminPin) {
      setUnlocked(true);
      setPinError(null);
      setPinInput("");
    } else {
      setPinError("PIN Admin tidak sesuai.");
    }
  };

  const handleSaveIdentityAndCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPin = newPin.trim();
    if (trimmedPin && (trimmedPin.length < 4 || trimmedPin.length > 12)) {
      setSaveMessage(
        "PIN Admin minimal 4 karakter atau kosongkan untuk tanpa PIN."
      );
      return;
    }
    const next: WallState = {
      ...state,
      settings: {
        ...state.settings,
        adminPin: trimmedPin,
      },
    };
    await commitAndNotify(
      next,
      "Perubahan konten, mode tayang, transisi, & pengaturan tersimpan & langsung tayang."
    );
  };

  const handleLogoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith("image/")) {
      setSaveMessage("Logo wajib berformat gambar (SVG, PNG, JPG, atau WebP).");
      return;
    }
    await saveBinaryFile(CUSTOM_LOGO_ID, file);
    setLogoRevision((r) => r + 1);
    await commitAndNotify(
      {
        ...state,
        settings: { ...state.settings, hasCustomLogo: true },
      },
      "Logo header kustom berhasil diperbarui."
    );
  };

  const handleResetLogo = async () => {
    await deleteBinaryFile(CUSTOM_LOGO_ID);
    setLogoRevision((r) => r + 1);
    await commitAndNotify(
      {
        ...state,
        settings: { ...state.settings, hasCustomLogo: false },
      },
      "Logo dikembalikan ke Lambang Pemkot Surabaya bawaan."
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
      { ...state, activeId: id },
      "Konten aktif diperbarui & langsung tayang di layar TV Wall."
    );
  };

  const handleAddItems = async (added: WallItem[]) => {
    const next: WallState = {
      ...state,
      items: [...added, ...state.items],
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
    setState((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  };

  const handleMoveItem = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= state.items.length) return;
    const copy = [...state.items];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    await commitAndNotify(
      { ...state, items: copy },
      "Urutan daftar tayang berhasil diperbarui."
    );
  };

  const handleToggleItem = async (item: WallItem) => {
    const nextEnabled = item.enabled === false;
    const nextItems = state.items.map((it) =>
      it.id === item.id ? { ...it, enabled: nextEnabled } : it
    );
    await commitAndNotify(
      { ...state, items: nextItems },
      nextEnabled
        ? `Konten "${item.name}" diaktifkan di TV Wall.`
        : `Konten "${item.name}" disembunyikan dari rotasi TV Wall.`
    );
  };

  const handleDeleteItem = async (item: WallItem) => {
    if (!item.builtinPath && item.kind !== "url") {
      await deleteBinaryFile(item.id);
    }
    const nextItems = state.items.filter((it) => it.id !== item.id);
    const nextActive =
      state.activeId === item.id ? (nextItems[0]?.id ?? "") : state.activeId;
    if (previewId === item.id) {
      setPreviewId(nextActive);
    }
    await commitAndNotify(
      { ...state, items: nextItems, activeId: nextActive },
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
    await deleteBinaryFile(CUSTOM_LOGO_ID);
    setLogoRevision((r) => r + 1);
    setNewPin("");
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

  if (loaded && !unlocked) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--color-paper)] p-6 text-[var(--color-ink)]">
        <form
          onSubmit={handleUnlock}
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
                Masukkan PIN Admin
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
              placeholder="Masukkan PIN Admin"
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
              href="/panel"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[var(--color-ink-2)] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali
            </Link>
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-[var(--color-accent)] px-5 text-sm font-semibold text-[var(--color-accent-ink)] transition-transform active:scale-[0.97]"
            >
              <Lock className="h-4 w-4" />
              Buka Admin
            </button>
          </div>
        </form>
      </div>
    );
  }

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
                Admin Pengelola Konten
              </span>
              <span className="truncate text-base font-bold text-[var(--color-ink)] sm:text-lg">
                {state.settings.orgTitle}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/panel"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 text-sm font-semibold text-[var(--color-ink)] hover:bg-[var(--color-paper-3)]"
            >
              <ArrowLeft className="h-4 w-4" />
              Ruang Kendali
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-[var(--color-accent)] px-5 text-sm font-semibold text-[var(--color-accent-ink)] transition-transform active:scale-[0.97]"
            >
              <Monitor className="h-4 w-4" />
              Lihat Layar TV Wall
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-ink)] sm:text-3xl">
              Editor Konten, Pratinjau Berkas, & Mode Slide Show
            </h1>
            <p className="mt-1 text-sm text-[var(--color-ink-2)]">
              Edit identitas header, pratinjau berkas langsung di layar 16:9, serta atur mode Still, Slide Show, dan efek transisi TV Wall.
            </p>
          </div>
          {saveMessage && (
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-accent)] bg-[var(--color-accent-wash)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)]">
              <Check className="h-4 w-4 shrink-0" />
              <span>{saveMessage}</span>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => void handleSaveIdentityAndCopy(e)}
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          {/* Left Column: Identitas, Logo, Tampilan Bingkai, Teks Web */}
          <div className="flex flex-col gap-6 lg:col-span-5">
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
                      setState((p) => ({
                        ...p,
                        settings: { ...p.settings, orgTitle: e.target.value },
                      }))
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
                      setState((p) => ({
                        ...p,
                        settings: {
                          ...p.settings,
                          orgSubtitle: e.target.value,
                        },
                      }))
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
                        setState((p) => ({
                          ...p,
                          settings: {
                            ...p.settings,
                            wallAccentPreset: e.target.value as WallAccentPreset,
                          },
                        }))
                      }
                      className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-medium text-[var(--color-ink)]"
                    >
                      <option value="midnight">Midnight Gelap</option>
                      <option value="pemkot-blue">Biru Pemkot</option>
                      <option value="emerald">Hijau Balai Kota</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
                      Rasio Tampil Media
                    </label>
                    <select
                      value={state.settings.fitMode}
                      onChange={(e) =>
                        setState((p) => ({
                          ...p,
                          settings: {
                            ...p.settings,
                            fitMode: e.target.value as "contain" | "cover",
                          },
                        }))
                      }
                      className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm font-medium text-[var(--color-ink)]"
                    >
                      <option value="contain">Pas Utuh (Tanpa Terpotong)</option>
                      <option value="cover">Isi Penuh (Full Layar)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-xs font-semibold text-[var(--color-ink)]">
                    <span>Tampilkan Header</span>
                    <input
                      type="checkbox"
                      checked={state.settings.showHeader}
                      onChange={(e) =>
                        setState((p) => ({
                          ...p,
                          settings: {
                            ...p.settings,
                            showHeader: e.target.checked,
                          },
                        }))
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
                        setState((p) => ({
                          ...p,
                          settings: {
                            ...p.settings,
                            showClock: e.target.checked,
                          },
                        }))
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
                        setState((p) => ({
                          ...p,
                          settings: {
                            ...p.settings,
                            videoLoop: e.target.checked,
                          },
                        }))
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
                        setState((p) => ({
                          ...p,
                          settings: {
                            ...p.settings,
                            videoMuted: e.target.checked,
                          },
                        }))
                      }
                      className="h-4 w-4 accent-[var(--color-accent)]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
                      Label Teks Berjalan
                    </label>
                    <input
                      type="text"
                      value={state.settings.tickerLabel}
                      onChange={(e) =>
                        setState((p) => ({
                          ...p,
                          settings: {
                            ...p.settings,
                            tickerLabel: e.target.value,
                          },
                        }))
                      }
                      className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
                      Teks Berjalan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={state.settings.tickerText}
                      onChange={(e) =>
                        setState((p) => ({
                          ...p,
                          settings: {
                            ...p.settings,
                            tickerText: e.target.value,
                          },
                        }))
                      }
                      placeholder="Kosongkan untuk sembunyikan"
                      className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)]"
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-5">
              <h2 className="text-base font-bold text-[var(--color-ink)]">
                Teks Ruang Kendali & Keamanan Lokal
              </h2>
              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
                    Judul Halaman Ruang Kendali (/panel)
                  </label>
                  <input
                    type="text"
                    value={state.settings.panelHeading}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        settings: {
                          ...p.settings,
                          panelHeading: e.target.value,
                        },
                      }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
                    Deskripsi Singkat Ruang Kendali
                  </label>
                  <textarea
                    rows={2}
                    value={state.settings.panelSubheading}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        settings: {
                          ...p.settings,
                          panelSubheading: e.target.value,
                        },
                      }))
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
                      setState((p) => ({
                        ...p,
                        settings: { ...p.settings, footerText: e.target.value },
                      }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
                    PIN Kunci Halaman Admin (4-12 karakter; kosongkan agar tanpa PIN)
                  </label>
                  <input
                    type="text"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="Kosongkan jika tanpa PIN"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)]"
                  />
                </div>
              </div>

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
                  className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-[var(--color-accent)] px-6 text-sm font-semibold text-[var(--color-accent-ink)] transition-transform active:scale-[0.97]"
                >
                  <Save className="h-4 w-4" />
                  Simpan Perubahan
                </button>
              </div>
            </section>
          </div>

          {/* Right Column: Live 16:9 Preview + Mode Slide Show / Still / Transisi + Editor Playlist */}
          <div className="flex flex-col gap-6 lg:col-span-7">
            <AdminPreviewBox
              items={state.items}
              previewItem={previewItem}
              liveActiveId={state.activeId}
              settings={state.settings}
              transitionKey={transitionKey}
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
              onMoveItem={(idx, dir) => void handleMoveItem(idx, dir)}
              onToggleItem={(item) => void handleToggleItem(item)}
              onDeleteItem={(item) => void handleDeleteItem(item)}
              onChangeDisplaySettings={(patch) =>
                void handleChangeDisplaySettings(patch)
              }
            />
          </div>
        </form>
      </main>

      <footer className="border-t border-[var(--color-rule)] py-5">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-4 text-xs text-[var(--color-muted)] sm:px-8">
          <span>{state.settings.footerText}</span>
          <Link
            href="/panel"
            className="font-semibold text-[var(--color-ink-2)] hover:underline"
          >
            Kembali ke Ruang Kendali
          </Link>
        </div>
      </footer>
    </div>
  );
}
