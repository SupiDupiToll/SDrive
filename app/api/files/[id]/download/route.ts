import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getFileAccess, getSharedFileAccess } from "@/lib/drive";
import { createDecryptedFileResponse } from "@/lib/file-response";
import { buildStreamshareDownloadLink } from "@/lib/streamshare";
import { decryptEncryptionKey } from "@/lib/key-encryption";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CLIENT_DOWNLOAD_THRESHOLD_BYTES = 10 * 1024 * 1024;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const token = new URL(request.url).searchParams.get("token");
    const disposition = new URL(request.url).searchParams.get("disposition") === "inline"
      ? "inline"
      : "attachment";
    const clientDownload = new URL(request.url).searchParams.get("client") === "1";
    const user = await getCurrentUser();

    const access = user ? await getFileAccess(id, user.id) : null;
    const shared = !access && token ? await getSharedFileAccess(id, token) : null;
    const file = access?.file ?? shared ?? null;

    if (!file) {
      return NextResponse.json({ error: "Nicht autorisiert." }, { status: 401 });
    }

    if (clientDownload && file.size > CLIENT_DOWNLOAD_THRESHOLD_BYTES) {
      if (!file.downloadLink) {
        return NextResponse.json(
          { error: "Client-Download erfordert einen Streamshare-Link." },
          { status: 409 },
        );
      }

      return NextResponse.json({
        mode: "client",
        name: file.name,
        mimeType: file.mimeType,
        downloadLink: buildStreamshareDownloadLink(file.storageKey),
        encryptionKey: decryptEncryptionKey(file.encryptionKey),
        iv: file.iv,
      });
    }

    return createDecryptedFileResponse(file, disposition);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
