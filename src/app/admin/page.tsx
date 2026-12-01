"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Lock,
  Monitor,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { useOrgLogo } from "@/hooks/useOrgLogo";
import {
  CUSTOM_LOGO_ID,
  DEFAULT_SETTINGS,
  STARTER_ITEMS,
  type WallAccentPreset,
  type WallItem,
  type WallState,
} from "@/lib/types";
import {
  deleteBinaryFile,
  formatBytes,
  getInitialWallState,
  getKindLabel,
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
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void loadWallState().then((s) => {
      setState(s);
      setNewPin(s.settings.adminPin || "");
      setUnlocked(!s.settings.adminPin);
      setLoaded(true);
    });
  }, []);

  const logoSrc = useOrgLogo(state.settings.hasCustomLogo, logoRevision);

  const commitAndNotify = async (next: WallState, msg: string) => {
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
      setSaveMessage("PIN Admin minimal 4 karakter atau kosongkan untuk tanpa PIN.");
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
      "Perubahan konten, header Diskominfo, dan pengaturan tersimpan & langsung tayang."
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
    const next: WallState = {
      ...state,
      settings: { ...state.settings, hasCustomLogo: true },
    };
    await commitAndNotify(next, "Logo header kustom berhasil diperbarui.");
  };

  const handleResetLogo = async () => {
    await deleteBinaryFile(CUSTOM_LOGO_ID);
    setLogoRevision((r) => r + 1);
    const next: WallState = {
      ...state,
      settings: { ...state.settings, hasCustomLogo: false },
    };
    await commitAndNotify(next, "Logo dikembalikan ke Lambang Pemkot Surabaya bawaan.");
  };

  const handleRenameItem = (id: string, name: string) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === id ? { ...it, name } : it)),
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
    await commitAndNotify(
      { ...state, items: nextItems, activeId: nextActive },
      `Konten "${item.name}" dihapus dari daftar.`
    );
  };

  const handleResetAll = async () => {
    await deleteBinaryFile(CUSTOM_LOGO_ID);
    setLogoRevision((r) => r + 1);
    setNewPin("");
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
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-8">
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

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-ink)] sm:text-3xl">
              Pengaturan Isi Web, Identitas Header, & Playlist
            </h1>
            <p className="mt-1 text-sm text-[var(--color-ink-2)]">
              Ubah logo, judul instansi, teks halaman utama, serta urutan dan visibilitas konten TV Wall dari perangkat ini.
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
          {/* Left Column: Identitas, Logo, Teks Web */}
          <div className="flex flex-col gap-6 lg:col-span-6">
            <section className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-5">
              <h2 className="text-base font-bold text-[var(--color-ink)]">
                Identitas Header & Logo Resmi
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
                      Warna Header Bingkai TV Wall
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
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-5">
              <h2 className="text-base font-bold text-[var(--color-ink)]">
                Teks Halaman Ruang Kendali & Keamanan Lokal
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
                    PIN Kunci Halaman Admin (Opsional, 4-12 karakter; kosongkan agar langsung terbuka)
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

          {/* Right Column: Manajemen Konten & Rotasi Playlist */}
          <div className="flex flex-col gap-6 lg:col-span-6">
            <section className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[var(--color-ink)]">
                    Daftar Konten & Urutan Tayang ({state.items.length})
                  </h2>
                  <p className="text-xs text-[var(--color-muted)]">
                    Ubah judul, atur urutan tampil, atau sembunyikan konten dari TV Wall.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="auto-rotate-select"
                    className="text-xs font-semibold text-[var(--color-ink-2)]"
                  >
                    Rotasi TV
                  </label>
                  <select
                    id="auto-rotate-select"
                    value={state.settings.autoRotateSec}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        settings: {
                          ...p.settings,
                          autoRotateSec: Number(e.target.value),
                        },
                      }))
                    }
                    className="min-h-[40px] rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-2.5 text-xs font-semibold text-[var(--color-ink)]"
                  >
                    <option value={0}>Manual</option>
                    <option value={10}>10 Detik</option>
                    <option value={15}>15 Detik</option>
                    <option value={30}>30 Detik</option>
                    <option value={60}>60 Detik</option>
                  </select>
                </div>
              </div>

              <ul className="mt-4 flex flex-col gap-2.5">
                {state.items.map((item, idx) => {
                  const isEnabled = item.enabled !== false;
                  return (
                    <li
                      key={item.id}
                      className={`rounded-lg border p-3 ${
                        isEnabled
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
                          onChange={(e) =>
                            handleRenameItem(item.id, e.target.value)
                          }
                          className="min-h-[40px] min-w-0 flex-1 rounded border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 text-sm font-semibold text-[var(--color-ink)]"
                        />
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => void handleMoveItem(idx, -1)}
                            aria-label="Naikkan urutan"
                            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded border border-[var(--color-rule)] text-[var(--color-ink)] disabled:opacity-35"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === state.items.length - 1}
                            onClick={() => void handleMoveItem(idx, 1)}
                            aria-label="Turunkan urutan"
                            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded border border-[var(--color-rule)] text-[var(--color-ink)] disabled:opacity-35"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleItem(item)}
                            aria-label={
                              isEnabled ? "Sembunyikan konten" : "Tampilkan konten"
                            }
                            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded border border-[var(--color-rule)] text-[var(--color-ink)]"
                          >
                            {isEnabled ? (
                              <Eye className="h-4 w-4 text-[var(--color-accent)]" />
                            ) : (
                              <EyeOff className="h-4 w-4 text-[var(--color-muted)]" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteItem(item)}
                            aria-label={`Hapus ${item.name}`}
                            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded border border-[var(--color-rule)] text-[var(--color-danger)]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <div className="font-mono-num mt-1.5 pl-8 text-xs text-[var(--color-muted)]">
                        {getKindLabel(item.kind)} ({formatBytes(item.sizeBytes)})
                        {!isEnabled ? " — Disembunyikan dari TV Wall" : ""}
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-4 rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] p-3 text-xs text-[var(--color-ink-2)]">
                Untuk menambah file Video, Gambar, Office baru, atau Link URL baru, gunakan panel unggah di{" "}
                <Link href="/panel" className="font-semibold text-[var(--color-accent)] underline">
                  Ruang Kendali
                </Link>
                , lalu klik <strong>Simpan Perubahan</strong> di kiri setelah mengganti judul atau pengaturan rotasi.
              </div>
            </section>
          </div>
        </form>
      </main>

      <footer className="border-t border-[var(--color-rule)] py-5">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-4 text-xs text-[var(--color-muted)] sm:px-8">
          <span>{state.settings.footerText}</span>
          <Link href="/panel" className="font-semibold text-[var(--color-ink-2)] hover:underline">
            Kembali ke Ruang Kendali
          </Link>
        </div>
      </footer>
    </div>
  );
}
