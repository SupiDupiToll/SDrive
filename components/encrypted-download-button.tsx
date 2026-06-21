"use client";

import { useState } from "react";
import { ActionGateDialog } from "@/components/action-gate-dialog";
import { TelegramAdGate } from "@/components/telegram-ad-gate";
import { decryptBlob } from "@/lib/file-crypto";
import { useClickThroughGate } from "@/components/use-click-through-gate";
import { useTelegram } from "@/components/telegram-provider";

type Props = {
  fileId: string;
  token?: string | null;
  filename: string;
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

export function EncryptedDownloadButton({ fileId, token, filename }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gateOpen, setGateOpen] = useState(false);
  const { unlockUrl } = useClickThroughGate();
  const { isInTelegram } = useTelegram();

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
          setGateOpen(true);
        }}
        type="button"
      >
        {busy ? "Arbeitet..." : "Download freischalten"}
      </button>
      {error ? (
        <p className="status status-error" style={{ marginTop: 10 }}>
          {error}
        </p>
      ) : null}

      {isInTelegram ? (
        <TelegramAdGate
          cancelLabel="Zurück"
          description={<p>Sieh dir kurz eine Werbung an, um den Download freizuschalten.</p>}
          followupLabel="Download starten"
          onCancel={() => setGateOpen(false)}
          onConfirm={() => {
            void handleDownload();
            setGateOpen(false);
          }}
          open={gateOpen}
          title="Download freischalten"
        />
      ) : (
        <ActionGateDialog
          confirmLabel="Freischalten"
          confirmHref={unlockUrl}
          followupDescription={
            <>
              <p>Der Link ist geöffnet.</p>
              <p>Klicke auf Weiter, um den Download direkt zu starten.</p>
            </>
          }
          followupLabel="Weiter"
          description={
            <>
              <p>
                Sie werden auf eine Werbeseite weitergeleitet. Dies ist
                erforderlich um den Service am laufen zu halten.
              </p>
              <p>Falls ein Popup kommt das bitte lösen</p>
              <h1>
                Schließe danach den Werbetab und komme auf diesen Tab zurück
              </h1>
              <p>Das Popup bleibt offen, bis du auf Weiter klickst.</p>
            </>
          }
          onCancel={() => setGateOpen(false)}
          onConfirm={() => {
            void handleDownload();
            setGateOpen(false);
          }}
          open={gateOpen}
          title="Download freischalten"
        />
      )}
    </div>
  );
}
