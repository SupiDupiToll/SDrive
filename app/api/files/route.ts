import { NextRequest, NextResponse } from "next/server";
import { listAccessibleFiles } from "@/lib/drive";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { ensureUploadWithinLimit } from "@/lib/limits";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function extractStreamshareIdentifier(downloadLink: string | null) {
  if (!downloadLink) {
    return null;
  }

  try {
    const url = new URL(downloadLink);
    const parts = url.pathname.split("/").filter(Boolean);
    return parts[parts.length - 1] || null;
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ files: [] });
    }

    const files = await listAccessibleFiles(user.id);
    return NextResponse.json({ files });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    const body = (await request.json().catch(() => null)) as
      | {
          name?: string;
          size?: number;
          mimeType?: string | null;
          encryptionKey?: string;
          iv?: string;
          storageKey?: string | null;
          deletionToken?: string | null;
          downloadLink?: string | null;
          folderId?: string | null;
        }
      | null;

    const name = String(body?.name ?? "").trim();
    const size = Number(body?.size ?? 0);
    const mimeType = String(body?.mimeType ?? "").trim() || null;
    const encryptionKey = String(body?.encryptionKey ?? "").trim();
    const iv = String(body?.iv ?? "").trim();
    const storageKey = String(body?.storageKey ?? "").trim() || null;
    const deletionToken = String(body?.deletionToken ?? "").trim() || null;
    const downloadLink = String(body?.downloadLink ?? "").trim() || null;
    const folderId = String(body?.folderId ?? "").trim() || null;

    if (!name || !encryptionKey || !iv || !downloadLink || !deletionToken) {
      return NextResponse.json(
        { error: "Unvollstaendige Upload-Daten." },
        { status: 400 },
      );
    }

    if (folderId) {
      const folder = await prisma.driveFolder.findFirst({
        where: { id: folderId, ownerId: user.id },
      });

      if (!folder) {
        return NextResponse.json(
          { error: "Ordner nicht gefunden." },
          { status: 404 },
        );
      }
    }

    await ensureUploadWithinLimit(user.id, Number.isFinite(size) ? Math.max(0, Math.floor(size)) : 0);

    const resolvedStorageKey = storageKey ?? extractStreamshareIdentifier(downloadLink);

    if (!resolvedStorageKey) {
      return NextResponse.json(
        { error: "Streamshare-Dateischluessel fehlt." },
        { status: 400 },
      );
    }

    const created = await prisma.driveFile.create({
      data: {
        ownerId: user.id,
        name,
        storageKey: resolvedStorageKey,
        deletionToken,
        downloadLink,
        size: Number.isFinite(size) ? Math.max(0, Math.floor(size)) : 0,
        mimeType,
        encryptionKey,
        iv,
        folderId,
      },
    });

    return NextResponse.json({ file: created }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
