import { NextRequest, NextResponse } from "next/server";
import { createDecryptedFileResponse } from "@/lib/file-response";
import {
  TRANSFER_ACCESS_COOKIE,
  isTransferPasswordEnabled,
  resolveTransferPackage,
  verifyTransferAccessCookieValue,
} from "@/lib/transfer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ token: string; fileId: string }> },
) {
  try {
    const { token, fileId } = await context.params;
    const transfer = await resolveTransferPackage(token);

    if (!transfer) {
      return NextResponse.json({ error: "Transfer nicht gefunden." }, { status: 404 });
    }

    const file = transfer.files.find((entry) => entry.id === fileId);
    if (!file) {
      return NextResponse.json({ error: "Datei nicht gefunden." }, { status: 404 });
    }

    const cookieValue = request.cookies.get(TRANSFER_ACCESS_COOKIE)?.value;
    const passwordProtected = isTransferPasswordEnabled(transfer);
    const unlocked = !passwordProtected || verifyTransferAccessCookieValue(cookieValue, token);

    if (!unlocked) {
      return NextResponse.json({ error: "Passwort erforderlich." }, { status: 403 });
    }

    return createDecryptedFileResponse(
      {
        storageKey: file.storageKey,
        name: file.name,
        mimeType: file.mimeType,
        encryptionKey: file.encryptionKey,
        iv: file.iv,
        downloadLink: file.downloadLink,
      },
      "attachment",
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
