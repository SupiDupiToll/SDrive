"use client";

import { useState } from "react";
import { ActionGateDialog } from "@/components/action-gate-dialog";
import { decryptBlob } from "@/lib/file-crypto";
import { useClickThroughGate } from "@/components/use-click-through-gate";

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
  const {
    openUnlockLink,
    resetUnlocked: resetDownloadUnlocked,
    unlocked: downloadUnlocked,
  } = useClickThroughGate();

  function openDownloadSuccessTab() {
    window.open("/transfer/success?kind=download", "_blank");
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
            resetDownloadUnlocked();
            void handleDownload();
            return;
          }

          setGateOpen(true);
        }}
        type="button"
      >
        {busy
          ? "Arbeitet..."
          : downloadUnlocked
            ? label
            : "Download freischalten"}
      </button>
      {error ? <p className="status status-error" style={{ marginTop: 10 }}>{error}</p> : null}

      <ActionGateDialog
        confirmLabel="Freischalten"
        description={
          <>
            <p>
              Der Link öffnet sich in einem neuen Tab. Falls dort ein Captcha
              kommt, bitte lösen und danach wieder hierher zurückkommen.
            </p>
            <p>Den neuen Tab danach einfach schließen.</p>
          </>
        }
        onCancel={() => setGateOpen(false)}
        onConfirm={() => {
          openUnlockLink();
          resetDownloadUnlocked();
          setGateOpen(false);
        }}
        open={gateOpen}
        title="Download freischalten"
      />
    </div>
  );
}
