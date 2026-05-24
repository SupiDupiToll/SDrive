import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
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

    const user = await requireUser();
    const { id } = await context.params;

    const folder = await prisma.driveFolder.findFirst({
      where: { id, ownerId: user.id },
      include: {
        files: true,
        children: true,
      },
    });

    if (!folder) {
      return NextResponse.json({ error: "Ordner nicht gefunden." }, { status: 404 });
    }

    if (folder.files.length > 0 || folder.children.length > 0) {
      return NextResponse.json(
        { error: "Ordner ist nicht leer." },
        { status: 409 },
      );
    }

    await prisma.driveFolder.delete({ where: { id } });

    return NextResponse.json({ message: "Ordner geloescht." });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
