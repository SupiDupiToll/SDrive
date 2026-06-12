import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { createFolderShareLink } from "@/lib/drive";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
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

    const user = await requireUser();
    const { id: folderId } = await context.params;

    const folder = await prisma.driveFolder.findFirst({
      where: { id: folderId, ownerId: user.id },
    });

    if (!folder) {
      return NextResponse.json({ error: "Ordner nicht gefunden." }, { status: 404 });
    }

    const shareLink = await createFolderShareLink({
      folderId,
      createdById: user.id,
      expiresAt: null,
    });

    return NextResponse.json({
      shareLink,
      shareUrl: `${env.APP_URL}/share/${shareLink.token}`,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
