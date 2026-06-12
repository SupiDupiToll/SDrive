import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rejectCrossOrigin } from "@/lib/request-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const crossOrigin = rejectCrossOrigin(request);
    if (crossOrigin) {
      return crossOrigin;
    }

    await requireAdmin();
    const { id } = await context.params;

    const [fileDeleted, folderDeleted] = await Promise.all([
      prisma.fileShareLink.deleteMany({
        where: { id },
      }),
      prisma.folderShareLink.deleteMany({
        where: { id },
      }),
    ]);

    if (fileDeleted.count === 0 && folderDeleted.count === 0) {
      return NextResponse.json(
        { error: "Link wurde nicht gefunden." },
        { status: 404 },
      );
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    const status = message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
