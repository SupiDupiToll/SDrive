import { NextRequest, NextResponse } from "next/server";
import { listAccessibleFiles } from "@/lib/drive";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { ensureUploadWithinLimit } from "@/lib/limits";
import { prisma } from "@/lib/prisma";
import { rejectCrossOrigin } from "@/lib/request-security";
import { buildStreamshareDownloadLink } from "@/lib/streamshare";
import {
  decryptEncryptionKey,
  encryptEncryptionKey,
} from "@/lib/key-encryption";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ files: [] });
    }

    const files = await listAccessibleFiles(user.id);
    return NextResponse.json({
      files: files.map((file) => ({
        ...file,
        encryptionKey: decryptEncryptionKey(file.encryptionKey),
      })),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const crossOrigin = rejectCrossOrigin(request);
    if (crossOrigin) {
      return crossOrigin;
    }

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
    const folderId = String(body?.folderId ?? "").trim() || null;

    if (!name || !encryptionKey || !iv || !deletionToken) {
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

    const resolvedStorageKey = storageKey ?? null;

    if (!resolvedStorageKey) {
      return NextResponse.json(
        { error: "Streamshare-Dateischluessel fehlt." },
        { status: 400 },
      );
    }

    const resolvedDownloadLink = buildStreamshareDownloadLink(resolvedStorageKey);

    const created = await prisma.driveFile.create({
      data: {
        ownerId: user.id,
        name,
        storageKey: resolvedStorageKey,
        deletionToken,
        downloadLink: resolvedDownloadLink,
        size: Number.isFinite(size) ? Math.max(0, Math.floor(size)) : 0,
        mimeType,
        encryptionKey: encryptEncryptionKey(encryptionKey),
        iv,
        folderId,
      },
    });

    return NextResponse.json(
      { file: { ...created, encryptionKey } },
      { status: 201 },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
