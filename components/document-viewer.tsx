"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ActionGateDialog } from "@/components/action-gate-dialog";
import { TelegramAdGate } from "@/components/telegram-ad-gate";
import { LoadingSpinner } from "@/components/loading-spinner";
import { isMicrosoftOfficeViewerSupportedFile } from "@/lib/file-types";
import { useClickThroughGate } from "@/components/use-click-through-gate";
import { useTelegram } from "@/components/telegram-provider";
import { isTelegram } from "@/lib/telegram";

type OfficeFile = {
  id: string;
  name: string;
  mimeType: string | null;
};

export type DocumentViewerProps = {
  file: OfficeFile;
  downloadUrl: string;
  backHref: string;
};

function openDirectFile(url: string) {
  const link = document.createElement("a");
  link.href = url;
  link.click();
}

export default function DocumentViewer({
  file,
  downloadUrl,
  backHref,
}: DocumentViewerProps) {
  const [publicUrl, setPublicUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadGateOpen, setDownloadGateOpen] = useState(false);
  const { unlockUrl } = useClickThroughGate();
  const { isInTelegram } = useTelegram();

  const supported = useMemo(
    () => isMicrosoftOfficeViewerSupportedFile(file),
    [file],
  );

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadPublicUrl() {
      if (!supported) {
        setPublicUrl(null);
        setLoading(false);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);
      setPublicUrl(null);

      try {
        const response = await fetch(`/api/files/${file.id}/public-url`, {
          method: "POST",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          const payload = (await response.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(
            payload?.error || "Die Vorschau konnte nicht vorbereitet werden.",
          );
        }

        const payload = (await response.json()) as {
          publicUrl?: string;
        };

        if (active) {
          setPublicUrl(payload.publicUrl ?? null);
        }
      } catch (loadError) {
        if (active && !controller.signal.aborted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Die Vorschau konnte nicht vorbereitet werden.",
          );
        }
      } finally {
        if (active && !controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadPublicUrl();

    return () => {
      active = false;
      controller.abort();
    };
  }, [file.id, supported]);

  const viewerUrl = publicUrl
    ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(publicUrl)}`
    : null;

  function handleDownload() {
    if (isInTelegram) {
      openDirectFile(downloadUrl);
    } else {
      window.open("/transfer/success?kind=download", "_blank");
      openDirectFile(downloadUrl);
    }
  }

  function handleDownloadClick() {
    setDownloadGateOpen(true);
  }

  return (
    <main id="main-content" className="app-shell editor-shell">
      <header className="topbar editor-topbar">
        <div className="brand-block">
          <div className="brand-mark">S</div>
          <div>
            <strong>Microsoft Office Online</strong>
            <span>{file.name}</span>
          </div>
        </div>

        <div className="editor-header-actions">
          <Link className="secondary-button" href={backHref}>
            Zur Ablage
          </Link>
          <button
            className="primary-button"
            onClick={handleDownloadClick}
            type="button"
          >
            Download freischalten
          </button>
        </div>
      </header>

      <section className="editor-frame">
        <div className="editor-frame-head">
          <div>
            <p className="eyebrow">Browser-Viewer</p>
            <h1>{file.name}</h1>
          </div>
          <div className="editor-status">
            <span className="status-pill status-pill-accent">
              {supported ? "Office-Dokument" : "Download"}
            </span>
          </div>
        </div>

        <div className="editor-stage">
          {!supported ? (
            <div className="viewer-empty">
              <div>
                <p>
                  Dieses Format wird im Microsoft Office Online Viewer nicht
                  unterstützt.
                </p>
                <p>Nutze den Download, um die Datei lokal zu öffnen.</p>
              </div>
              <button
                className="primary-button"
                onClick={handleDownloadClick}
                type="button"
              >
                Download freischalten
              </button>
            </div>
          ) : loading || !viewerUrl ? (
            <div className="editor-loading">
              {error ? (
                <div className="viewer-empty">
                  <div>
                    <p>{error}</p>
                    <p>Du kannst die Datei stattdessen herunterladen.</p>
                  </div>
                  <button
                    className="primary-button"
                    onClick={handleDownloadClick}
                    type="button"
                  >
                    Download freischalten
                  </button>
                </div>
              ) : (
                <LoadingSpinner label="Datei wird geladen" />
              )}
            </div>
          ) : error ? (
            <div className="viewer-empty">
              <div>
                <p>{error}</p>
                <p>Du kannst die Datei stattdessen herunterladen.</p>
              </div>
              <button
                className="primary-button"
                onClick={handleDownloadClick}
                type="button"
              >
                Download freischalten
              </button>
            </div>
          ) : (
            <iframe
              className="viewer-iframe"
              src={viewerUrl}
              title={`Microsoft Office Online Viewer: ${file.name}`}
            />
          )}
        </div>

        {isTelegram() ? (
          <TelegramAdGate
            cancelLabel="Zurück"
            description={<p>Sieh dir kurz eine Werbung an, um den Download freizuschalten.</p>}
            followupLabel="Download starten"
            onCancel={() => setDownloadGateOpen(false)}
            onConfirm={() => {
              handleDownload();
              setDownloadGateOpen(false);
            }}
            open={downloadGateOpen}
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
            onCancel={() => setDownloadGateOpen(false)}
            onConfirm={() => {
              handleDownload();
              setDownloadGateOpen(false);
            }}
            open={downloadGateOpen}
            title="Download freischalten"
          />
        )}
      </section>
    </main>
  );
}
