import { NextResponse } from "next/server";
import { getFileAccess, resolveShareLink } from "@/lib/drive";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteStoredFile, writeStoredFile } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function saveUploadedFile(request: Request, id: string) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Nicht autorisiert." }, { status: 401 });
  }

  const access = await getFileAccess(id, user.id);
  if (!access) {
    return NextResponse.json({ error: "Datei nicht gefunden." }, { status: 404 });
  }

  if (access.role === "VIEWER") {
    return NextResponse.json(
      { error: "Keine Bearbeitungsrechte fuer diese Datei." },
      { status: 403 },
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const name = String(formData.get("name") ?? access.file.name).trim();
  const size = Number(formData.get("size") ?? access.file.size);
  const mimeType = String(formData.get("mimeType") ?? access.file.mimeType ?? "")
    .trim() || null;
  const encryptionKey = String(formData.get("encryptionKey") ?? "").trim();
  const iv = String(formData.get("iv") ?? "").trim();

  if (!(file instanceof File) || !name || !encryptionKey || !iv) {
    return NextResponse.json(
      { error: "Unvollstaendige Speicher-Daten." },
      { status: 400 },
    );
  }

  const payload = new Uint8Array(await file.arrayBuffer());
  await writeStoredFile(access.file.storageKey, payload);

  const updated = await prisma.driveFile.update({
    where: { id },
    data: {
      name,
      size: Number.isFinite(size) ? Math.max(0, Math.floor(size)) : payload.byteLength,
      mimeType,
      encryptionKey,
      iv,
    },
  });

  return NextResponse.json({ file: updated });
}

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
    const { id } = await context.params;
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: "Nicht autorisiert." }, { status: 401 });
    }

    const access = await getFileAccess(id, user.id);
    if (!access) {
      return NextResponse.json({ error: "Datei nicht gefunden." }, { status: 404 });
    }

    if (access.file.ownerId !== user.id) {
      return NextResponse.json(
        { error: "Nur der Besitzer darf Dateien löschen." },
        { status: 403 },
      );
    }

    await deleteStoredFile(access.file.storageKey);
    await prisma.driveFile.delete({ where: { id } });

    return NextResponse.json({ message: "Datei gelöscht." });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return saveUploadedFile(request, id);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return saveUploadedFile(request, id);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
