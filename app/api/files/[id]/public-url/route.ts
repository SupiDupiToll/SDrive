import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createShareLink, getFileAccess } from "@/lib/drive";
import { env } from "@/lib/env";
import { rejectCrossOrigin } from "@/lib/request-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const crossOrigin = rejectCrossOrigin(request);
    if (crossOrigin) {
      return crossOrigin;
    }

    const { id } = await context.params;
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: "Nicht autorisiert." }, { status: 401 });
    }

    const access = await getFileAccess(id, user.id);

    if (!access) {
      return NextResponse.json({ error: "Datei nicht gefunden." }, { status: 404 });
    }

    const expiresAt = new Date(Date.now() + 60_000);
    const shareLink = await createShareLink({
      fileId: access.file.id,
      createdById: user.id,
      role: "VIEWER",
      expiresAt,
    });

    return NextResponse.json({
      publicUrl: new URL(
        `/d/${shareLink.token}?disposition=inline`,
        env.APP_URL,
      ).toString(),
      expiresAt: shareLink.expiresAt?.toISOString() ?? expiresAt.toISOString(),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
