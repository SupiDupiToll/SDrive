import { webcrypto } from "node:crypto";
import { NextResponse } from "next/server";

type FilePayload = {
  storageKey: string;
  name: string;
  mimeType: string | null;
  encryptionKey: string;
  iv: string;
  downloadLink?: string | null;
};

function toArrayBuffer(bytes: ArrayBufferView) {
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}

export async function createDecryptedFileResponse(
  file: FilePayload,
  disposition: "attachment" | "inline",
) {
  const cryptoApi = globalThis.crypto ?? webcrypto;
  if (!cryptoApi?.subtle) {
    throw new Error("WebCrypto ist in diesem Umfeld nicht verfuegbar.");
  }

  const encrypted = await loadEncryptedFile(file);
  const keyBytes = Buffer.from(file.encryptionKey, "base64");
  const ivBytes = Buffer.from(file.iv, "base64");

  const key = await cryptoApi.subtle.importKey(
    "raw",
    toArrayBuffer(keyBytes),
    { name: "AES-GCM" },
    false,
    ["decrypt"],
  );

  const plain = await cryptoApi.subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(ivBytes) },
    key,
    toArrayBuffer(encrypted),
  );

  const responseBytes = new Uint8Array(plain);
  const contentType = file.mimeType || "application/octet-stream";
  const contentName = file.name;

  return new NextResponse(responseBytes, {
    headers: {
      "Content-Type": contentType,
      "Content-Length": responseBytes.byteLength.toString(),
      "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(contentName)}`,
      "Cache-Control": "no-store",
    },
  });
}

async function loadEncryptedFile(file: FilePayload) {
  if (file.downloadLink) {
    const response = await fetch(file.downloadLink, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(
        `Datei konnte nicht von Streamshare geladen werden (${response.status}).`,
      );
    }

    return Buffer.from(await response.arrayBuffer());
  }

  const { readStoredFile } = await import("@/lib/storage");
  return readStoredFile(file.storageKey);
}
