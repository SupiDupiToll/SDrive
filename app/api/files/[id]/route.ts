import { NextResponse } from "next/server";
import { getFileAccess, getSharedFileAccess } from "@/lib/drive";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteStoredFile } from "@/lib/storage";
import { rejectCrossOrigin } from "@/lib/request-security";
import { buildStreamshareDownloadLink, deleteFileOnStreamshare } from "@/lib/streamshare";
import { encryptEncryptionKey } from "@/lib/key-encryption";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function saveUploadedFile(request: Request, id: string) {
  const crossOrigin = rejectCrossOrigin(request);
  if (crossOrigin) {
    return crossOrigin;
  }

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

  const body = (await request.json().catch(() => null)) as
    | {
        name?: string;
        size?: number;
      mimeType?: string | null;
      encryptionKey?: string;
      iv?: string;
      storageKey?: string | null;
      deletionToken?: string | null;
    }
    | null;
  const name = String(body?.name ?? access.file.name).trim();
  const size = Number(body?.size ?? access.file.size);
  const mimeType = String(body?.mimeType ?? access.file.mimeType ?? "")
    .trim() || null;
  const encryptionKey = String(body?.encryptionKey ?? "").trim();
  const iv = String(body?.iv ?? "").trim();
  const storageKey = String(body?.storageKey ?? "").trim() || null;
  const deletionToken = String(body?.deletionToken ?? "").trim() || null;

  if (!name || !encryptionKey || !iv || !deletionToken) {
    return NextResponse.json(
      { error: "Unvollstaendige Speicher-Daten." },
      { status: 400 },
    );
  }

  const resolvedStorageKey = storageKey ?? null;

  if (!resolvedStorageKey) {
    return NextResponse.json(
      { error: "Streamshare-Dateischluessel fehlt." },
      { status: 400 },
    );
  }

  const resolvedDownloadLink = buildStreamshareDownloadLink(resolvedStorageKey);

  const updated = await prisma.driveFile.update({
    where: { id },
    data: {
      name,
      storageKey: resolvedStorageKey,
      deletionToken,
      downloadLink: resolvedDownloadLink,
      size: Number.isFinite(size) ? Math.max(0, Math.floor(size)) : access.file.size,
      mimeType,
      encryptionKey: encryptEncryptionKey(encryptionKey),
      iv,
    },
  });

  if (access.file.deletionToken) {
    void deleteFileOnStreamshare({
      fileIdentifier: access.file.storageKey,
      deletionToken: access.file.deletionToken,
    }).catch(() => undefined);
  } else {
    void deleteStoredFile(access.file.storageKey).catch(() => undefined);
  }

  return NextResponse.json({ file: { ...updated, encryptionKey } });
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
    const shared = !access && token ? await getSharedFileAccess(id, token) : null;
    const file = access?.file ?? shared ?? null;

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

    if (access.file.ownerId !== user.id) {
      return NextResponse.json(
        { error: "Nur der Besitzer darf Dateien löschen." },
        { status: 403 },
      );
    }

    if (access.file.deletionToken) {
      await deleteFileOnStreamshare({
        fileIdentifier: access.file.storageKey,
        deletionToken: access.file.deletionToken,
      });
    } else {
      await deleteStoredFile(access.file.storageKey);
    }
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
