import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { verifyAdminPin } from "@/lib/server/adminAuth";
import { loadServerWallState } from "@/lib/server/cloudWallStore";

const ALLOWED_BLOB_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "text/csv",
];

export async function POST(request: Request): Promise<NextResponse> {
  if (
    !process.env.BLOB_READ_WRITE_TOKEN?.trim() &&
    !process.env.BLOB_STORE_ID?.trim()
  ) {
    return NextResponse.json(
      {
        error:
          "Vercel Blob belum terhubung. Tambahkan Vercel Blob di menu Storage untuk upload file lintas perangkat.",
      },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  try {
    const body = (await request.json()) as HandleUploadBody;
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        let pin = "";
        if (clientPayload) {
          try {
            const parsed = JSON.parse(clientPayload) as { pin?: string };
            pin = parsed.pin ?? "";
          } catch {
            pin = "";
          }
        }
        const currentState = await loadServerWallState();
        if (!verifyAdminPin(pin, currentState)) {
          throw new Error("Password Admin tidak valid untuk upload media.");
        }
        return {
          allowedContentTypes: ALLOWED_BLOB_TYPES,
          addRandomSuffix: true,
          maximumSizeInBytes: 100 * 1024 * 1024,
        };
      },
      onUploadCompleted: async () => {
        // State persistence happens via /api/wall-state after upload completes
      },
    });

    return NextResponse.json(jsonResponse, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal membuat token upload media.",
      },
      { status: 400, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
