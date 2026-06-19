"use client";

import { useState } from "react";
import { ActionGateDialog } from "@/components/action-gate-dialog";
import { decryptBlob } from "@/lib/file-crypto";

type Props = {
  fileId: string;
  token?: string | null;
  filename: string;
  label?: string;
};

function triggerDownload(blob: Blob, filename: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function downloadFromResponse(response: Response, filename: string) {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const payload = (await response.json()) as {
      downloadLink?: string | null;
      encryptionKey?: string | null;
      iv?: string | null;
      mimeType?: string | null;
      name?: string | null;
    };

    if (!payload.downloadLink || !payload.encryptionKey || !payload.iv) {
      throw new Error("Download-Metadaten fehlen.");
    }

    const encryptedResponse = await fetch(payload.downloadLink, {
      cache: "no-store",
    });

    if (!encryptedResponse.ok) {
      throw new Error("Datei konnte nicht von Streamshare geladen werden.");
    }

    const encryptedBlob = await encryptedResponse.blob();
    const decryptedBlob = await decryptBlob(encryptedBlob, {
      encryptionKey: payload.encryptionKey,
      iv: payload.iv,
      mimeType: payload.mimeType,
    });

    triggerDownload(decryptedBlob, payload.name || filename);
    return;
  }

  const blob = await response.blob();
  triggerDownload(blob, filename);
}

export function EncryptedDownloadButton({
  fileId,
  token,
  filename,
  label = "Download",
}: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gateOpen, setGateOpen] = useState(false);
  const [downloadUnlocked, setDownloadUnlocked] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    try {
      return window.sessionStorage.getItem("drive-hub:download-unlocked") === "1";
    } catch {
      return false;
    }
  });

  function openDownloadSuccessTab() {
    window.open("/transfer/success?kind=download", "_blank");
  }

  function rememberDownloadUnlocked() {
    setDownloadUnlocked(true);

    try {
      window.sessionStorage.setItem("drive-hub:download-unlocked", "1");
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  }

  async function handleDownload() {
    setBusy(true);
    setError(null);

    try {
      openDownloadSuccessTab();
      const url = token
        ? `/api/files/${fileId}/download?token=${encodeURIComponent(token)}&client=1`
        : `/api/files/${fileId}/download?client=1`;
      const response = await fetch(url, { cache: "no-store" });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(payload?.error || "Download fehlgeschlagen.");
      }

      await downloadFromResponse(response, filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        className="primary-button"
        disabled={busy}
        onClick={() => {
          if (downloadUnlocked) {
            void handleDownload();
            return;
          }

          setGateOpen(true);
        }}
        type="button"
      >
        {busy ? "Arbeitet..." : label}
      </button>
      {error ? <p className="status status-error" style={{ marginTop: 10 }}>{error}</p> : null}

      <ActionGateDialog
        confirmLabel="Download freischalten"
        description={
          <>
            <p>
              Der Download startet anschließend in einem neuen Tab oder direkt
              im Browser. Falls ein Captcha erscheint, dort abschließen und
              den Tab danach wieder schließen.
            </p>
            <p>Danach kannst du hier direkt weitermachen.</p>
          </>
        }
        onCancel={() => setGateOpen(false)}
        onConfirm={() => {
          rememberDownloadUnlocked();
          setGateOpen(false);
          void handleDownload();
        }}
        open={gateOpen}
        title="Download öffnen"
      />
    </div>
  );
}
