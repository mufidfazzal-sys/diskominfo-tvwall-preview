import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAdminPin } from "@/lib/server/adminAuth";
import {
  getCloudCapabilities,
  loadServerWallState,
} from "@/lib/server/cloudWallStore";

const AuthBodySchema = z.object({
  pin: z.string().trim().min(1).max(64),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = AuthBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Password Admin wajib diisi." },
        { status: 400, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const currentState = await loadServerWallState();
    const valid = verifyAdminPin(parsed.data.pin, currentState);
    if (!valid) {
      return NextResponse.json(
        { ok: false, error: "Password Admin tidak sesuai." },
        { status: 401, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    return NextResponse.json(
      { ok: true, capabilities: getCloudCapabilities() },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Permintaan otentikasi tidak valid." },
      { status: 400, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
