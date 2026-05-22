"use client";

import { useState } from "react";
import {
  base64ToBytes,
  toArrayBuffer,
} from "@/lib/file-crypto";

type Props = {
  fileId: string;
  fileName: string;
  mimeType: string | null;
  encryptionKey: string;
  iv: string;
  token?: string | null;
  label?: string;
};

async function decryptAndSave(
  fileName: string,
  mimeType: string | null,
  encryptionKey: string,
  iv: string,
  encrypted: ArrayBuffer,
) {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) {
    throw new Error("WebCrypto ist in diesem Browser nicht verfuegbar.");
  }

  const keyBytes = base64ToBytes(encryptionKey);
  const key = await cryptoApi.subtle.importKey(
    "raw",
    toArrayBuffer(keyBytes),
    { name: "AES-GCM" },
    false,
    ["decrypt"],
  );

  const plain = await cryptoApi.subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(base64ToBytes(iv)) },
    key,
    encrypted,
  );

  const blob = new Blob([plain], {
    type: mimeType || "application/octet-stream",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export function EncryptedDownloadButton({
  fileId,
  fileName,
  mimeType,
  encryptionKey,
  iv,
  token,
  label = "Download",
}: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload() {
    setBusy(true);
    setError(null);

    try {
      const searchParams = token ? `?token=${encodeURIComponent(token)}` : "";
      const response = await fetch(`/api/files/${fileId}/download${searchParams}`, {
        cache: "no-store",
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || "Download fehlgeschlagen.");
      }

      await decryptAndSave(fileName, mimeType, encryptionKey, iv, await response.arrayBuffer());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button className="primary-button" disabled={busy} onClick={() => void handleDownload()} type="button">
        {busy ? "Arbeitet..." : label}
      </button>
      {error ? <p className="status status-error" style={{ marginTop: 10 }}>{error}</p> : null}
    </div>
  );
}
