import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { env } from "@/lib/env";

const PREFIX = "enc:v1:";
const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const KEY_LENGTH = 32;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBytes(value: ArrayBufferView): Uint8Array<ArrayBuffer> {
  return new Uint8Array(
    value.buffer as ArrayBuffer,
    value.byteOffset,
    value.byteLength,
  ).slice();
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  return toBytes(Buffer.from(value, "base64"));
}

function toBase64(value: ArrayBufferView): string {
  return Buffer.from(toBytes(value)).toString("base64");
}

function concatBytes(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const total = parts.reduce((sum, part) => sum + part.byteLength, 0);
  const result = new Uint8Array(total);
  let offset = 0;

  for (const part of parts) {
    result.set(part, offset);
    offset += part.byteLength;
  }

  return result;
}

function getMasterKey() {
  const key = fromBase64(env.ENCRYPTION_KEY);

  if (key.length !== KEY_LENGTH) {
    throw new Error(
      "ENCRYPTION_KEY muss 32 Bytes lang sein (Base64-kodiert).",
    );
  }

  return key;
}

export function isEncryptedEncryptionKey(value: string) {
  return value.startsWith(PREFIX);
}

export function encryptEncryptionKey(plainKey: string) {
  if (isEncryptedEncryptionKey(plainKey)) {
    return plainKey;
  }

  const iv = toBytes(randomBytes(IV_LENGTH));
  const cipher = createCipheriv(ALGORITHM, getMasterKey(), iv);
  const encrypted = concatBytes([
    toBytes(cipher.update(encoder.encode(plainKey))),
    toBytes(cipher.final()),
  ]);
  const tag = cipher.getAuthTag();

  return `${PREFIX}${toBase64(iv)}:${toBase64(tag)}:${toBase64(encrypted)}`;
}

export function decryptEncryptionKey(stored: string) {
  // Alte, unverschluesselte Werte bleiben lesbar, bis das Backfill-Skript sie umstellt.
  if (!isEncryptedEncryptionKey(stored)) {
    return stored;
  }

  const [ivB64, tagB64, dataB64] = stored.slice(PREFIX.length).split(":");
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error("Gespeicherter Schluessel ist ungueltig.");
  }

  const decipher = createDecipheriv(
    ALGORITHM,
    getMasterKey(),
    fromBase64(ivB64),
  );
  decipher.setAuthTag(fromBase64(tagB64));

  const plain = concatBytes([
    toBytes(decipher.update(fromBase64(dataB64))),
    toBytes(decipher.final()),
  ]);

  return decoder.decode(plain);
}
