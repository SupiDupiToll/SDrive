import { NextResponse } from "next/server";
import { deleteStoredFile } from "@/lib/storage";
import { getFileAccess, resolveShareLink } from "@/lib/drive";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    const token = new URL(request.url).searchParams.get("token");

    if (!user && !token) {
      return NextResponse.json({ error: "Nicht autorisiert." }, { status: 401 });
    }

    const access = user ? await getFileAccess(id, user.id) : null;
    const share = !access && token ? await resolveShareLink(token) : null;
    const file = access?.file ?? share?.file ?? null;

    if (!file) {
      return NextResponse.json({ error: "Datei nicht gefunden." }, { status: 404 });
    }

    return NextResponse.json({
      file: {
        id: file.id,
        name: file.name,
        size: file.size,
        mimeType: file.mimeType,
        createdAt: file.createdAt,
        updatedAt: file.updatedAt,
        ownerId: file.ownerId,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const file = await prisma.driveFile.findUnique({ where: { id } });

    if (!file) {
      return NextResponse.json({ error: "Datei nicht gefunden." }, { status: 404 });
    }

    if (file.ownerId !== user.id) {
      return NextResponse.json({ error: "Nur der Besitzer darf loeschen." }, { status: 403 });
    }

    await prisma.driveFile.delete({ where: { id } });
    await deleteStoredFile(file.storageKey);

    return NextResponse.json({ message: "Datei geloescht." });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
