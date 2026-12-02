import { upload } from "@vercel/blob/client";
import {
  DEFAULT_SETTINGS,
  STARTER_ITEMS,
  type WallItem,
  type WallSettings,
  type WallState,
} from "./types";

export interface CloudCapabilitiesSnapshot {
  redisConfigured: boolean;
  blobConfigured: boolean;
  storageMode: "upstash-redis" | "vercel-blob" | "local-file" | "unconfigured";
  envAdminLock: boolean;
}

const DB_NAME = "diskominfo-tvwall-db";
const DB_VERSION = 1;
const STORE_FILES = "files";
const STORE_META = "meta";
const STATE_KEY = "wall-state";
const LOCAL_MIRROR_KEY = "diskominfo-tvwall-state-v1";
const CHANNEL_NAME = "diskominfo-tvwall-sync";

function openWallDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_FILES)) {
        db.createObjectStore(STORE_FILES);
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveBinaryFile(id: string, file: Blob): Promise<void> {
  const db = await openWallDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_FILES, "readwrite");
    tx.objectStore(STORE_FILES).put(file, id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getBinaryFile(id: string): Promise<Blob | null> {
  const db = await openWallDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_FILES, "readonly");
    const req = tx.objectStore(STORE_FILES).get(id);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as Blob | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function deleteBinaryFile(id: string): Promise<void> {
  const db = await openWallDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_FILES, "readwrite");
    tx.objectStore(STORE_FILES).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

function normalizeSettings(raw?: Partial<WallSettings>): WallSettings {
  const merged: WallSettings = { ...DEFAULT_SETTINGS, ...(raw ?? {}) };
  if (!raw?.displayMode && (raw?.autoRotateSec ?? 0) > 0) {
    merged.displayMode = "slideshow";
  }
  if (!raw?.adminPin || !raw.adminPin.trim()) {
    merged.adminPin = DEFAULT_SETTINGS.adminPin;
  }
  const rawScale = Number(merged.displayScalePct);
  merged.displayScalePct = Number.isFinite(rawScale)
    ? Math.min(125, Math.max(70, Math.round(rawScale)))
    : 100;
  if (
    raw?.footerText ===
    "Dinas Komunikasi dan Informatika Kota Surabaya: Sistem TV Wall & Pratinjau Media"
  ) {
    merged.footerText = DEFAULT_SETTINGS.footerText;
  }
  return merged;
}

export function normalizeWallState(raw: Partial<WallState>): WallState {
  const items =
    Array.isArray(raw.items) && raw.items.length > 0 ? raw.items : STARTER_ITEMS;
  return {
    items,
    activeId: raw.activeId || items[0].id,
    settings: normalizeSettings(raw.settings),
    updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : Date.now(),
  };
}

export function getInitialWallState(): WallState {
  return {
    items: STARTER_ITEMS,
    activeId: STARTER_ITEMS[0].id,
    settings: DEFAULT_SETTINGS,
    updatedAt: 0,
  };
}

export function getLocalMirrorState(): WallState {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(LOCAL_MIRROR_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WallState>;
        if (Array.isArray(parsed.items) && parsed.items.length > 0) {
          return {
            items: parsed.items,
            activeId: parsed.activeId || parsed.items[0].id,
            settings: normalizeSettings(parsed.settings),
            updatedAt: parsed.updatedAt ?? Date.now(),
          };
        }
      }
    } catch {
      // Fallback to initial state below
    }
  }
  return getInitialWallState();
}

export async function loadWallState(): Promise<WallState> {
  try {
    const db = await openWallDb();
    const fromDb = await new Promise<WallState | null>((resolve, reject) => {
      const tx = db.transaction(STORE_META, "readonly");
      const req = tx.objectStore(STORE_META).get(STATE_KEY);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as WallState | undefined) ?? null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
    if (fromDb && Array.isArray(fromDb.items) && fromDb.items.length > 0) {
      return {
        items: fromDb.items,
        activeId: fromDb.activeId || fromDb.items[0].id,
        settings: normalizeSettings(fromDb.settings),
        updatedAt: fromDb.updatedAt ?? Date.now(),
      };
    }
  } catch {
    // Ignore IDB failure and fallback to local mirror
  }
  return getLocalMirrorState();
}

export interface PersistResult {
  ok: boolean;
  cloudSynced?: boolean;
  capabilities?: CloudCapabilitiesSnapshot;
  error?: string;
}

export async function fetchRemoteWallState(
  fresh = false
): Promise<{
  state: WallState;
  capabilities: CloudCapabilitiesSnapshot;
} | null> {
  if (typeof window === "undefined") return null;
  try {
    const endpoint = fresh ? "/api/wall-state/?fresh=1" : "/api/wall-state/";
    const res = await fetch(endpoint, {
      method: "GET",
      cache: fresh ? "no-store" : "default",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      state?: Partial<WallState>;
      capabilities?: CloudCapabilitiesSnapshot;
    };
    if (!data?.state || !data.capabilities) return null;
    const normalized = normalizeWallState(data.state);
    return { state: normalized, capabilities: data.capabilities };
  } catch {
    return null;
  }
}

export async function uploadMediaToCloud(
  file: File,
  adminPin: string
): Promise<{ url?: string; skipped?: boolean; error?: string }> {
  try {
    const blob = await upload(file.name, file, {
      access: "public",
      handleUploadUrl: "/api/blob-token/",
      clientPayload: JSON.stringify({ pin: adminPin }),
    });
    return { url: blob.url };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upload cloud gagal.";
    if (msg.includes("Vercel Blob belum terhubung") || msg.includes("503")) {
      return { skipped: true, error: msg };
    }
    return { error: msg };
  }
}

export async function verifyAdminPinRemote(pin: string): Promise<{
  ok: boolean;
  capabilities?: CloudCapabilitiesSnapshot;
  error?: string;
}> {
  try {
    const res = await fetch("/api/admin-auth/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
      cache: "no-store",
    });
    const data = (await res.json()) as {
      ok?: boolean;
      capabilities?: CloudCapabilitiesSnapshot;
      error?: string;
    };
    return {
      ok: Boolean(res.ok && data.ok),
      capabilities: data.capabilities,
      error: data.error,
    };
  } catch {
    return { ok: false, error: "Gagal terhubung ke server otentikasi." };
  }
}

export async function saveLocalStateSnapshot(state: WallState): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(state));
  } catch {
    // Ignore localStorage mirror error
  }
  try {
    const db = await openWallDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, "readwrite");
      tx.objectStore(STORE_META).put(state, STATE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore IDB mirror error
  }
}

export async function persistAndBroadcastState(
  state: WallState,
  adminPin?: string
): Promise<PersistResult> {
  const nextState: WallState = {
    ...state,
    updatedAt: Date.now(),
  };

  let localOk = false;
  let idbOk = false;
  let lastError: string | undefined;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(nextState));
      localOk = true;
    } catch (err) {
      lastError =
        err instanceof Error ? err.message : "Gagal menulis ke localStorage.";
    }
  }

  try {
    const db = await openWallDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, "readwrite");
      tx.objectStore(STORE_META).put(nextState, STATE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
    idbOk = true;
  } catch (err) {
    lastError =
      err instanceof Error ? err.message : "Gagal menulis ke IndexedDB.";
  }

  if (typeof BroadcastChannel !== "undefined") {
    try {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: "STATE_UPDATED", updatedAt: nextState.updatedAt });
      ch.close();
    } catch {
      // Ignore BroadcastChannel restriction in isolated contexts
    }
  }

  let cloudSynced = false;
  let cloudError: string | undefined;
  let capabilities: CloudCapabilitiesSnapshot | undefined;

  if (adminPin && typeof window !== "undefined") {
    try {
      const res = await fetch("/api/wall-state/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-pin": adminPin,
        },
        body: JSON.stringify(nextState),
        cache: "no-store",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        capabilities?: CloudCapabilitiesSnapshot;
      };
      capabilities = data.capabilities;
      if (res.ok && data.ok) {
        cloudSynced = true;
      } else {
        cloudError = data.error || `Gagal sinkron ke server (${res.status}).`;
      }
    } catch {
      cloudError = "Koneksi ke server sinkronisasi TV Wall terputus.";
    }
  }

  if (!localOk && !idbOk && !cloudSynced) {
    return {
      ok: false,
      cloudSynced: false,
      capabilities,
      error:
        cloudError ||
        lastError ||
        "Penyimpanan browser dan server gagal. Perubahan tidak tersimpan.",
    };
  }

  return {
    ok: !cloudError,
    cloudSynced,
    capabilities,
    error: cloudError,
  };
}

export function subscribeWallUpdates(onUpdate: () => void): () => void {
  let ch: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = () => onUpdate();
    } catch {
      ch = null;
    }
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key === LOCAL_MIRROR_KEY) onUpdate();
  };
  const onFocusOrPageShow = () => onUpdate();
  const onVisibility = () => {
    if (document.visibilityState === "visible") onUpdate();
  };

  window.addEventListener("storage", onStorage);
  window.addEventListener("focus", onFocusOrPageShow);
  window.addEventListener("pageshow", onFocusOrPageShow);
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    if (ch) ch.close();
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("focus", onFocusOrPageShow);
    window.removeEventListener("pageshow", onFocusOrPageShow);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "Tautan Web";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getKindLabel(kind: WallItem["kind"]): string {
  switch (kind) {
    case "image":
      return "Gambar";
    case "video":
      return "Video";
    case "pdf":
      return "Dokumen PDF";
    case "docx":
      return "Microsoft Word";
    case "xlsx":
      return "Microsoft Excel";
    case "pptx":
      return "PowerPoint";
    case "url":
      return "Link URL";
  }
}

export function updateSettingsPatch(
  prev: WallState,
  patch: Partial<WallSettings>
): WallState {
  return {
    ...prev,
    settings: { ...prev.settings, ...patch },
  };
}
