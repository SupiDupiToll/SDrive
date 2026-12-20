import { webcrypto } from "node:crypto";
import { NextResponse } from "next/server";
import { decryptEncryptionKey } from "@/lib/key-encryption";
import { STREAMSHARE_BASE } from "@/lib/streamshare";

type FilePayload = {
  storageKey: string;
  name: string;
  mimeType: string | null;
  encryptionKey: string;
  iv: string;
  downloadLink?: string | null;
};

function toArrayBuffer(bytes: ArrayBufferView | ArrayBuffer) {
  if (bytes instanceof ArrayBuffer) {
    return bytes;
  }

  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}

const CHUNKED_MAGIC = [0x53, 0x44, 0x43, 0x31]; // SDC1

function readUint32BE(bytes: Uint8Array, offset: number) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(
    offset,
    false,
  );
}

function isChunkedPayload(bytes: Uint8Array) {
  return (
    bytes.length > 9 &&
    CHUNKED_MAGIC.every((value, index) => bytes[index] === value) &&
    bytes[4] === 1
  );
}

function isSafeStreamshareDownloadLink(
  downloadLink: string | null | undefined,
): downloadLink is string {
  if (!downloadLink) {
    return false;
  }

  try {
    const url = new URL(downloadLink);
    return (
      url.origin === STREAMSHARE_BASE &&
      url.pathname.startsWith("/download/") &&
      url.pathname.split("/").filter(Boolean).length >= 2
    );
  } catch {
    return false;
  }
}

type ChunkRecord = {
  iv: Uint8Array;
  encrypted: Uint8Array;
};

function parseChunkedPayload(bytes: Uint8Array) {
  if (!isChunkedPayload(bytes)) {
    return null;
  }

  const chunkSize = readUint32BE(bytes, 5);
  let offset = 9;
  const chunks: ChunkRecord[] = [];

  while (offset < bytes.length) {
    if (offset + 1 > bytes.length) {
      throw new Error("Datei ist beschädigt.");
    }

    const ivLength = bytes[offset];
    offset += 1;

    if (offset + ivLength + 4 > bytes.length) {
      throw new Error("Datei ist beschädigt.");
    }

    const iv = bytes.slice(offset, offset + ivLength);
    offset += ivLength;

    const encryptedLength = readUint32BE(bytes, offset);
    offset += 4;

    if (offset + encryptedLength > bytes.length) {
      throw new Error("Datei ist beschädigt.");
    }

    const encrypted = bytes.slice(offset, offset + encryptedLength);
    offset += encryptedLength;
    chunks.push({ iv, encrypted });
  }

  return { chunkSize, chunks };
}

export async function createDecryptedFileResponse(
  file: FilePayload,
  disposition: "attachment" | "inline",
) {
  const cryptoApi = globalThis.crypto ?? webcrypto;
  if (!cryptoApi?.subtle) {
    throw new Error("WebCrypto ist in diesem Umfeld nicht verfuegbar.");
  }

  const encrypted = Uint8Array.from(await loadEncryptedFile(file));
  const keyBytes = Uint8Array.from(
    Buffer.from(decryptEncryptionKey(file.encryptionKey), "base64"),
  );
  const key = await cryptoApi.subtle.importKey(
    "raw",
    toArrayBuffer(keyBytes),
    { name: "AES-GCM" },
    false,
    ["decrypt"],
  );

  const chunked = parseChunkedPayload(encrypted);
  const responseBytes = chunked
    ? await decryptChunkedPayload(cryptoApi, key, chunked.chunks)
    : new Uint8Array(
        await cryptoApi.subtle.decrypt(
          {
            name: "AES-GCM",
            iv: toArrayBuffer(Uint8Array.from(Buffer.from(file.iv, "base64"))),
          },
          key,
          toArrayBuffer(encrypted),
        ),
      );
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
  const downloadLink = file.downloadLink;
  if (isSafeStreamshareDownloadLink(downloadLink)) {
    const response = await fetch(downloadLink, { cache: "no-store" });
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

async function decryptChunkedPayload(
  cryptoApi: Crypto,
  key: CryptoKey,
  chunks: ChunkRecord[],
) {
  const plainChunks: Uint8Array[] = [];

  for (const chunk of chunks) {
    const plain = await cryptoApi.subtle.decrypt(
      { name: "AES-GCM", iv: toArrayBuffer(chunk.iv) },
      key,
      toArrayBuffer(chunk.encrypted),
    );
    plainChunks.push(new Uint8Array(plain));
  }

  const totalLength = plainChunks.reduce((sum, entry) => sum + entry.byteLength, 0);
  const response = new Uint8Array(totalLength);
  let offset = 0;

  for (const entry of plainChunks) {
    response.set(entry, offset);
    offset += entry.byteLength;
  }

  return response;
}
