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
