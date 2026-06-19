"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ActionGateDialog } from "@/components/action-gate-dialog";
import { LoadingSpinner } from "@/components/loading-spinner";
import { isMicrosoftOfficeViewerSupportedFile } from "@/lib/file-types";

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
  const [downloadUnlocked, setDownloadUnlocked] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    try {
      return window.sessionStorage.getItem("drive-hub:viewer-download-unlocked") === "1";
    } catch {
      return false;
    }
  });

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
          const payload = (await response.json().catch(() => null)) as
            | { error?: string }
            | null;
          throw new Error(payload?.error || "Die Vorschau konnte nicht vorbereitet werden.");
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

  function openDownloadSuccessTab() {
    window.open("/transfer/success?kind=download", "_blank");
  }

  function rememberDownloadUnlocked() {
    setDownloadUnlocked(true);

    try {
      window.sessionStorage.setItem("drive-hub:viewer-download-unlocked", "1");
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  }

  function handleDownload() {
    openDownloadSuccessTab();
    openDirectFile(downloadUrl);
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
            onClick={() => {
              if (downloadUnlocked) {
                handleDownload();
                return;
              }

              setDownloadGateOpen(true);
            }}
            type="button"
          >
            Download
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
                <p>Dieses Format wird im Microsoft Office Online Viewer nicht unterstützt.</p>
                <p>Nutze den Download, um die Datei lokal zu öffnen.</p>
              </div>
              <button
                className="primary-button"
                onClick={() => {
                  if (downloadUnlocked) {
                    handleDownload();
                    return;
                  }

                  setDownloadGateOpen(true);
                }}
                type="button"
              >
                Download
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
                    onClick={() => {
                      if (downloadUnlocked) {
                        handleDownload();
                        return;
                      }

                      setDownloadGateOpen(true);
                    }}
                    type="button"
                  >
                    Download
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
                onClick={() => {
                  if (downloadUnlocked) {
                    handleDownload();
                    return;
                  }

                  setDownloadGateOpen(true);
                }}
                type="button"
              >
                Download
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

        <ActionGateDialog
          confirmLabel="Download freischalten"
          description={
            <>
              <p>
                Der Download wird in einem neuen Tab vorbereitet oder direkt
                gestartet. Falls ein Captcha erscheint, dort abschließen und
                den Tab danach wieder schließen.
              </p>
              <p>Danach kannst du hier direkt weitermachen.</p>
            </>
          }
          onCancel={() => setDownloadGateOpen(false)}
          onConfirm={() => {
            rememberDownloadUnlocked();
            setDownloadGateOpen(false);
            handleDownload();
          }}
          open={downloadGateOpen}
          title="Download öffnen"
        />
      </section>
    </main>
  );
}
