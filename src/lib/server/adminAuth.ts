import "server-only";
import crypto from "node:crypto";
import { DEFAULT_SETTINGS, type WallState } from "@/lib/types";

function digestPin(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

export function resolveExpectedAdminPin(currentState?: WallState | null): string {
  const envPin = process.env.ADMIN_PASSWORD?.trim();
  if (envPin) return envPin;
  const storedPin = currentState?.settings?.adminPin?.trim();
  if (storedPin) return storedPin;
  return DEFAULT_SETTINGS.adminPin;
}

export function verifyAdminPin(
  candidate: string,
  currentState?: WallState | null
): boolean {
  const provided = candidate.trim();
  if (!provided) return false;
  const expected = resolveExpectedAdminPin(currentState);
  return crypto.timingSafeEqual(digestPin(provided), digestPin(expected));
}
