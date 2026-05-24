export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
}

export function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}

export function toArrayBuffer(bytes: ArrayBufferView | ArrayBuffer): ArrayBuffer {
  if (bytes instanceof ArrayBuffer) {
    return bytes;
  }

  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}

const CHUNKED_MAGIC = new Uint8Array([0x53, 0x44, 0x43, 0x31]); // SDC1
const CHUNK_SIZE = 512 * 1024;
const IV_SIZE = 12;

function encodeUint32BE(value: number) {
  const bytes = new Uint8Array(4);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, value >>> 0, false);
  return bytes;
}

async function encryptChunk(
  cryptoApi: Crypto,
  key: CryptoKey,
  chunk: ArrayBuffer,
) {
  const iv = cryptoApi.getRandomValues(new Uint8Array(IV_SIZE));
  const encrypted = await cryptoApi.subtle.encrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    key,
    chunk,
  );

  return {
    iv,
    encrypted: new Uint8Array(encrypted),
  };
}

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

export async function encryptBlob(blob: Blob) {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) {
    throw new Error("WebCrypto ist in diesem Browser nicht verfuegbar.");
  }

  const key = await cryptoApi.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  );
  const rawKey = await cryptoApi.subtle.exportKey("raw", key);
  const parts: BlobPart[] = [
    toArrayBuffer(CHUNKED_MAGIC),
    toArrayBuffer(new Uint8Array([1])),
    toArrayBuffer(encodeUint32BE(CHUNK_SIZE)),
  ];

  for (let offset = 0; offset < blob.size; offset += CHUNK_SIZE) {
    const chunk = await blob.slice(offset, offset + CHUNK_SIZE).arrayBuffer();

    let encryptedChunk;
    try {
      encryptedChunk = await encryptChunk(cryptoApi, key, chunk);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Verschluesselung fehlgeschlagen.";
      throw new Error(`Datei konnte nicht verschluesselt werden: ${message}`);
    }

    parts.push(
      toArrayBuffer(new Uint8Array([encryptedChunk.iv.length])),
      toArrayBuffer(encryptedChunk.iv),
      toArrayBuffer(encodeUint32BE(encryptedChunk.encrypted.byteLength)),
      toArrayBuffer(encryptedChunk.encrypted),
    );
  }

  return {
    encryptedBlob: new Blob(parts, { type: "application/octet-stream" }),
    encryptionKey: bytesToBase64(new Uint8Array(rawKey)),
    iv: bytesToBase64(cryptoApi.getRandomValues(new Uint8Array(IV_SIZE))),
  };
}

export async function encryptFile(file: File) {
  return encryptBlob(file);
}

export async function decryptBlob(blob: Blob, options: {
  encryptionKey: string;
  iv: string;
  mimeType?: string | null;
}) {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) {
    throw new Error("WebCrypto ist in diesem Browser nicht verfuegbar.");
  }

  const encrypted = new Uint8Array(await blob.arrayBuffer());
  const key = await cryptoApi.subtle.importKey(
    "raw",
    toArrayBuffer(base64ToBytes(options.encryptionKey)),
    { name: "AES-GCM" },
    false,
    ["decrypt"],
  );

  const chunked = parseChunkedPayload(encrypted);
  const plainBytes = chunked
    ? await decryptChunkedPayload(cryptoApi, key, chunked.chunks)
    : new Uint8Array(
        await cryptoApi.subtle.decrypt(
          {
            name: "AES-GCM",
            iv: toArrayBuffer(base64ToBytes(options.iv)),
          },
          key,
          toArrayBuffer(encrypted),
        ),
      );

  return new Blob([plainBytes], {
    type: options.mimeType || "application/octet-stream",
  });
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
