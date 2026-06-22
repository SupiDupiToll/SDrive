"use client";

import { useEffect, useRef, useState } from "react";
import { ActionGateDialog } from "@/components/action-gate-dialog";
import { TelegramAdGate } from "@/components/telegram-ad-gate";
import { decryptBlob } from "@/lib/file-crypto";
import { useClickThroughGate } from "@/components/use-click-through-gate";
import { isTelegram } from "@/lib/telegram";

type ShareActionsMenuProps = {
  fileId: string;
  filename: string;
  token: string;
  publicUrl: string;
  shareUrl: string;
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

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "true");
  textarea.style.position = "absolute";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
}

function buildReportMailto(params: {
  filename: string;
  fileId: string;
  token: string;
  shareUrl: string;
  publicUrl: string;
}) {
  const currentUrl = window.location.href;
  const subject = `Meldung zu geteilter Datei: ${params.filename}`;
  const body = [
    "Bitte den folgenden geteilten Link pruefen:",
    "",
    `Datei: ${params.filename}`,
    `Datei-ID: ${params.fileId}`,
    `Transfer-/Share-Token: ${params.token}`,
    `Aktuelle URL: ${currentUrl}`,
    `Share-URL: ${params.shareUrl}`,
    `Direkt-URL: ${params.publicUrl}`,
    "",
    "Grund der Meldung:",
    "",
  ].join("\n");

  return `mailto:abuse@sdtoll.de?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function ShareActionsMenu({
  fileId,
  filename,
  token,
  publicUrl,
  shareUrl,
}: ShareActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [gateOpen, setGateOpen] = useState(false);
  const { unlockUrl } = useClickThroughGate();
  const [pendingAction, setPendingAction] = useState<
    "download" | "report" | "preview" | null
  >(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  function openDownloadSuccessTab() {
    window.open("/transfer/success?kind=download", "_blank");
  }

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  async function handleDownload() {
    setBusy(true);
    setStatus(null);

    try {
      if (!isTelegram()) openDownloadSuccessTab();
      const response = await fetch(
        `/api/files/${fileId}/download?token=${encodeURIComponent(token)}&client=1`,
        { cache: "no-store" },
      );

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(payload?.error || "Download fehlgeschlagen.");
      }

      await downloadFromResponse(response, filename);
      setStatus("Download gestartet");
      setOpen(false);
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Download fehlgeschlagen.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleCopyLink() {
    try {
      await copyText(shareUrl);
      setStatus("Link kopiert");
      setOpen(false);
    } catch {
      setStatus("Link konnte nicht kopiert werden.");
    }
  }

  function handleOpenPreview() {
    if (isTelegram()) {
      window.location.href = publicUrl;
    } else {
      window.open(publicUrl, "_blank", "noopener,noreferrer");
    }
    setOpen(false);
  }

  function handleReport() {
    window.location.href = buildReportMailto({
      filename,
      fileId,
      token,
      shareUrl,
      publicUrl,
    });
    setOpen(false);
  }

  function handleGateOpen() {
    setGateOpen(true);
    setOpen(false);
  }

  return (
    <div className="share-actions-menu" ref={menuRef}>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Aktionen"
        className="secondary-button share-actions-trigger"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span aria-hidden="true">⋯</span>
        <span>Aktionen</span>
      </button>

      {open ? (
        <div className="share-actions-popover" role="menu">
          <button
            className="share-action-item"
            disabled={busy}
            onClick={() => {
              setPendingAction("download");
              handleGateOpen();
            }}
            role="menuitem"
            type="button"
          >
            <span>
              <strong>{busy ? "Lädt..." : "Herunterladen"}</strong>
              <small>Lokale Datei speichern</small>
            </span>
          </button>

          <button
            className="share-action-item"
            onClick={() => void handleCopyLink()}
            role="menuitem"
            type="button"
          >
            <span>
              <strong>Link kopieren</strong>
              <small>Teilen-Link in die Zwischenablage</small>
            </span>
          </button>

          <button
            className="share-action-item"
            onClick={() => {
              setPendingAction("report");
              handleGateOpen();
            }}
            role="menuitem"
            type="button"
          >
            <span>
              <strong>Missbrauch melden</strong>
              <small>Abuse-Mail an sdtoll.de öffnen</small>
            </span>
          </button>

          <button
            className="share-action-item"
            onClick={() => {
              setPendingAction("preview");
              handleGateOpen();
            }}
            role="menuitem"
            type="button"
          >
            <span>
              <strong>In neuem Tab öffnen</strong>
              <small>Datei direkt ansehen</small>
            </span>
          </button>

          {status ? <p className="share-action-status">{status}</p> : null}
        </div>
      ) : null}

      {isTelegram() ? (
        <TelegramAdGate
          cancelLabel="Zurück"
          description={<p>Sieh dir kurz eine Werbung an, um die Aktion freizuschalten.</p>}
          followupLabel="Aktion ausführen"
          onCancel={() => setGateOpen(false)}
          onConfirm={() => {
            const nextAction = pendingAction;
            setPendingAction(null);
            setGateOpen(false);

            if (nextAction === "download") {
              void handleDownload();
              return;
            }

            if (nextAction === "report") {
              handleReport();
              return;
            }

            if (nextAction === "preview") {
              handleOpenPreview();
            }
          }}
          open={gateOpen}
          title="Aktion freischalten"
        />
      ) : (
        <ActionGateDialog
          confirmLabel="Freischalten"
          confirmHref={unlockUrl}
          followupDescription={
            <>
              <p>Der Link ist geöffnet.</p>
              <p>Klicke auf Weiter, um die gewählte Aktion auszuführen.</p>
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
            const nextAction = pendingAction;
            setPendingAction(null);
            setGateOpen(false);

            if (nextAction === "download") {
              void handleDownload();
              return;
            }

            if (nextAction === "report") {
              handleReport();
              return;
            }

            if (nextAction === "preview") {
              handleOpenPreview();
            }
          }}
          open={gateOpen}
          title="Aktion freischalten"
        />
      )}
    </div>
  );
}
