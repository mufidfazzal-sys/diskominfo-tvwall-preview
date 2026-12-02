import { NextResponse } from "next/server";
import {
  resolveExpectedAdminPin,
  verifyAdminPin,
} from "@/lib/server/adminAuth";
import {
  getCloudCapabilities,
  loadServerWallState,
  saveServerWallState,
} from "@/lib/server/cloudWallStore";
import {
  sanitizePublicWallState,
  WallStateSchema,
} from "@/lib/server/wallSchema";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const fresh = url.searchParams.get("fresh") === "1";
  const state = await loadServerWallState();
  const capabilities = getCloudCapabilities();

  const headers: Record<string, string> = fresh
    ? { "Cache-Control": "private, no-store" }
    : {
        "Cache-Control": "public, max-age=0, s-maxage=2, stale-while-revalidate=3",
        "CDN-Cache-Control": "public, s-maxage=2, stale-while-revalidate=3",
      };

  return NextResponse.json(
    {
      state: sanitizePublicWallState(state),
      capabilities,
    },
    { headers }
  );
}

export async function POST(req: Request) {
  try {
    const adminPinHeader = req.headers.get("x-admin-pin") ?? "";
    const currentState = await loadServerWallState();

    if (!verifyAdminPin(adminPinHeader, currentState)) {
      return NextResponse.json(
        { ok: false, error: "Sesi Admin tidak valid atau password salah." },
        { status: 401, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const body = await req.json();
    const parsed = WallStateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Format data TV Wall tidak valid." },
        { status: 400, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const capabilities = getCloudCapabilities();
    if (capabilities.storageMode === "unconfigured") {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Database Cloud belum terhubung di Vercel. Aktifkan Upstash Redis di menu Vercel Storage terlebih dahulu.",
          capabilities,
        },
        { status: 503, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const incomingPin = parsed.data.settings.adminPin.trim();
    const nextPin =
      incomingPin.length >= 4 && incomingPin.length <= 24
        ? incomingPin
        : resolveExpectedAdminPin(currentState);

    const saved = await saveServerWallState({
      ...parsed.data,
      settings: {
        ...parsed.data.settings,
        adminPin: nextPin,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        state: sanitizePublicWallState(saved),
        capabilities,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Gagal menyimpan data TV Wall ke server.",
      },
      { status: 500, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
