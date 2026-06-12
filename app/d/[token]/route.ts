import { NextResponse } from "next/server";
import { createDecryptedFileResponse } from "@/lib/file-response";
import { resolveShareLink } from "@/lib/drive";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await context.params;
    const disposition = new URL(request.url).searchParams.get("disposition") === "inline"
      ? "inline"
      : "attachment";
    const share = await resolveShareLink(token);

    if (!share || share.kind !== "FILE") {
      return NextResponse.json(
        { error: "Datei nicht gefunden." },
        { status: 404 },
      );
    }

    return createDecryptedFileResponse(share.file, disposition);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
