import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getFileAccess, getSharedFileAccess } from "@/lib/drive";
import { buildStreamshareDownloadLink } from "@/lib/streamshare";
import { decryptEncryptionKey } from "@/lib/key-encryption";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const token = new URL(request.url).searchParams.get("token");
    const user = await getCurrentUser();

    const access = user ? await getFileAccess(id, user.id) : null;
    const shared = !access && token ? await getSharedFileAccess(id, token) : null;
    const file = access?.file ?? shared ?? null;

    if (!file) {
      return NextResponse.json({ error: "Nicht autorisiert." }, { status: 401 });
    }

    if (!file.storageKey) {
      return NextResponse.json(
        { error: "Stream-Konfiguration nicht verfügbar." },
        { status: 409 },
      );
    }

    // Return streaming configuration for client-side decryption
    return NextResponse.json({
      streamUrl: buildStreamshareDownloadLink(file.storageKey),
      mimeType: file.mimeType,
      size: file.size,
      encryptionKey: decryptEncryptionKey(file.encryptionKey),
      iv: file.iv,
      name: file.name,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
