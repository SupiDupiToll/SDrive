import { NextRequest, NextResponse } from "next/server";
import { createStorageKey, listAccessibleFiles } from "@/lib/drive";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { ensureUploadWithinLimit } from "@/lib/limits";
import { prisma } from "@/lib/prisma";
import { writeStoredFile } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
    const formData = await request.formData();
    const file = formData.get("file");
    const name = String(formData.get("name") ?? "").trim();
    const size = Number(formData.get("size") ?? 0);
    const mimeType = String(formData.get("mimeType") ?? "").trim() || null;
    const encryptionKey = String(formData.get("encryptionKey") ?? "").trim();
    const iv = String(formData.get("iv") ?? "").trim();
    const folderId = String(formData.get("folderId") ?? "").trim() || null;

    if (!(file instanceof File) || !name || !encryptionKey || !iv) {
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

    const storageKey = createStorageKey();
    const payload = new Uint8Array(await file.arrayBuffer());
    await writeStoredFile(storageKey, payload);

    const created = await prisma.driveFile.create({
      data: {
        ownerId: user.id,
        name,
        storageKey,
        size: Number.isFinite(size) ? Math.max(0, Math.floor(size)) : payload.byteLength,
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
