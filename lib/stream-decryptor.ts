"use client";

const CHUNK_SIZE = 256 * 1024; // 256KB chunks

interface StreamConfig {
  streamUrl: string;
  encryptionKey: string;
  iv: string;
  mimeType: string;
  size: number;
}

export class StreamDecryptor {
  private crypto = globalThis.crypto;
  private key: CryptoKey | null = null;
  private iv: Uint8Array;

  constructor(streamConfig: StreamConfig) {
    this.iv = this.base64ToUint8Array(streamConfig.iv);
  }

  async initialize(keyBase64: string) {
    const keyBytes = this.base64ToUint8Array(keyBase64);
    this.key = await this.crypto.subtle.importKey(
      "raw",
      keyBytes as BufferSource,
      { name: "AES-GCM" },
      false,
      ["decrypt"],
    );
  }

  private base64ToUint8Array(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }

  async decryptChunk(encryptedChunk: Uint8Array): Promise<Uint8Array> {
    if (!this.key) {
      throw new Error("Decryptor not initialized");
    }

    try {
      const decrypted = await this.crypto.subtle.decrypt(
        { name: "AES-GCM", iv: this.iv as BufferSource },
        this.key,
        encryptedChunk as BufferSource,
      );
      return new Uint8Array(decrypted);
    } catch (error) {
      throw new Error(
        `Fehler beim Entschlüsseln: ${error instanceof Error ? error.message : "Unbekannter Fehler"}`,
      );
    }
  }
}

export async function streamVideoWithDecryption(
  streamUrl: string,
  encryptionKey: string,
  iv: string,
  mimeType: string = "video/mp4",
  onProgress?: (progress: { downloaded: number; total: number }) => void,
): Promise<Blob> {
  const decryptor = new StreamDecryptor({
    streamUrl,
    encryptionKey,
    iv,
    mimeType,
    size: 0,
  });

  await decryptor.initialize(encryptionKey);

  const chunks: Uint8Array[] = [];
  let totalDownloaded = 0;

  try {
    // Fetch the encrypted stream
    const response = await fetch(streamUrl, { cache: "no-store" });

    if (!response.ok) {
      throw new Error(
        `Stream-Download fehlgeschlagen: ${response.statusText}`,
      );
    }

    const contentLength = response.headers.get("content-length");
    const total = contentLength ? parseInt(contentLength, 10) : 0;

    if (!response.body) {
      throw new Error("Response hat keinen Body");
    }

    const reader = response.body.getReader();

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        if (value) {
          totalDownloaded += value.length;
          onProgress?.({ downloaded: totalDownloaded, total });

          const decrypted = await decryptor.decryptChunk(value);
          chunks.push(decrypted);
        }
      }
    } finally {
      reader.releaseLock();
    }
  } catch (error) {
    throw error instanceof Error 
      ? error 
      : new Error("Fehler beim Streaming des Videos");
  }

  // Combine all chunks into a single blob
  return new Blob(chunks as BlobPart[], { type: mimeType });
}

