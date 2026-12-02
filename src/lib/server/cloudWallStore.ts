import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { get as getBlob, put as putBlob } from "@vercel/blob";
import type { WallState } from "@/lib/types";
import { getDefaultWallState, WallStateSchema } from "./wallSchema";

const REDIS_STATE_KEY = "diskominfo:tvwall:state:v1";
const BLOB_STATE_PATH = "diskominfo-tvwall/state.json";
const LOCAL_DATA_FILE = path.join(process.cwd(), ".data", "tvwall-state.json");

export interface CloudCapabilities {
  redisConfigured: boolean;
  blobConfigured: boolean;
  storageMode: "upstash-redis" | "vercel-blob" | "local-file" | "unconfigured";
  envAdminLock: boolean;
}

function getRedisCreds(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    process.env.KV_REST_API_URL?.trim() ||
    "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim() ||
    "";
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

function isBlobAvailable(): boolean {
  return Boolean(
    process.env.STATE_READ_WRITE_TOKEN?.trim() ||
      process.env.BLOB_READ_WRITE_TOKEN?.trim() ||
      process.env.BLOB_STORE_ID?.trim()
  );
}

export function getCloudCapabilities(): CloudCapabilities {
  const redisConfigured = Boolean(getRedisCreds());
  const blobConfigured = isBlobAvailable();
  const isVercel = Boolean(process.env.VERCEL);
  const storageMode = redisConfigured
    ? "upstash-redis"
    : blobConfigured
      ? "vercel-blob"
      : isVercel
        ? "unconfigured"
        : "local-file";

  return {
    redisConfigured,
    blobConfigured,
    storageMode,
    envAdminLock: Boolean(process.env.ADMIN_PASSWORD?.trim()),
  };
}

async function runRedisCommand<T>(command: unknown[]): Promise<T> {
  const creds = getRedisCreds();
  if (!creds) {
    throw new Error("Upstash Redis belum dikonfigurasi.");
  }
  const res = await fetch(creds.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${creds.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Redis error (${res.status}): ${text.slice(0, 120)}`);
  }
  const data = (await res.json()) as { result: T; error?: string };
  if (data.error) {
    throw new Error(`Redis command error: ${data.error}`);
  }
  return data.result;
}

let memoryFallbackState: WallState | null = null;

export async function loadServerWallState(): Promise<WallState> {
  const caps = getCloudCapabilities();

  if (caps.storageMode === "upstash-redis") {
    try {
      const raw = await runRedisCommand<string | null>(["GET", REDIS_STATE_KEY]);
      if (raw) {
        const parsed = WallStateSchema.safeParse(JSON.parse(raw));
        if (parsed.success) {
          return parsed.data;
        }
      }
    } catch (err) {
      console.error("[cloudWallStore] Redis read error:", err);
    }
    return getDefaultWallState();
  }

  if (caps.storageMode === "vercel-blob") {
    const privateStateToken = process.env.STATE_READ_WRITE_TOKEN?.trim();
    try {
      const result = privateStateToken
        ? await getBlob(BLOB_STATE_PATH, {
            access: "private",
            useCache: false,
            token: privateStateToken,
          })
        : await getBlob(BLOB_STATE_PATH, {
            access: "public",
            useCache: false,
          });
      if (result && result.statusCode === 200) {
        const raw = await new Response(result.stream).text();
        const parsed = WallStateSchema.safeParse(JSON.parse(raw));
        if (parsed.success) {
          return parsed.data;
        }
      }
    } catch (err) {
      console.error("[cloudWallStore] Blob read error:", err);
    }
    return getDefaultWallState();
  }

  if (caps.storageMode === "local-file") {
    try {
      const raw = await fs.readFile(LOCAL_DATA_FILE, "utf8");
      const parsed = WallStateSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        return parsed.data;
      }
    } catch {
      // File may not exist yet
    }
    return getDefaultWallState();
  }

  return memoryFallbackState ?? getDefaultWallState();
}

export async function saveServerWallState(state: WallState): Promise<WallState> {
  const caps = getCloudCapabilities();
  const nextState: WallState = {
    ...state,
    updatedAt: Date.now(),
  };

  if (caps.storageMode === "upstash-redis") {
    await runRedisCommand<string>([
      "SET",
      REDIS_STATE_KEY,
      JSON.stringify(nextState),
    ]);
    return nextState;
  }

  if (caps.storageMode === "vercel-blob") {
    const privateStateToken = process.env.STATE_READ_WRITE_TOKEN?.trim();
    if (privateStateToken) {
      await putBlob(BLOB_STATE_PATH, JSON.stringify(nextState), {
        access: "private",
        allowOverwrite: true,
        addRandomSuffix: false,
        contentType: "application/json",
        token: privateStateToken,
      });
    } else {
      await putBlob(BLOB_STATE_PATH, JSON.stringify(nextState), {
        access: "public",
        allowOverwrite: true,
        addRandomSuffix: false,
        contentType: "application/json",
        cacheControlMaxAge: 1,
      });
    }
    return nextState;
  }

  if (caps.storageMode === "local-file") {
    await fs.mkdir(path.dirname(LOCAL_DATA_FILE), { recursive: true });
    await fs.writeFile(LOCAL_DATA_FILE, JSON.stringify(nextState, null, 2), "utf8");
    return nextState;
  }

  memoryFallbackState = nextState;
  return nextState;
}
