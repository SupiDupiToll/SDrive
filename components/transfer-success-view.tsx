"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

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

function formatDate(value: string | null) {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleString("de-DE");
}

function filenameFromContentDisposition(disposition: string | null) {
  if (!disposition) return null;

  const utf8Match = disposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return utf8Match[1];
    }
  }

  const plainMatch = disposition.match(/filename\s*=\s*("?)([^";]+)\1/i);
  return plainMatch?.[2] ?? null;
}

function triggerDownload(blob: Blob, filename: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

type TransferSuccessViewProps = {
  autoDownload: boolean;
  downloadUrl: string | null;
  expiresAt: string | null;
  kind: "download" | "drive" | "upload";
  uploadCount: number | null;
  uploadName: string | null;
  passwordEnabled: boolean;
  transferUrl: string | null;
};

export function TransferSuccessView({
  autoDownload,
  downloadUrl,
  expiresAt,
  kind,
  uploadCount,
  uploadName,
  passwordEnabled,
  transferUrl,
}: TransferSuccessViewProps) {
  const [copied, setCopied] = useState(false);
  const [turnstileToken] = useState<string | null>(() => {
    if (typeof window === "undefined" || kind !== "download") {
      return null;
    }

    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) {
      return null;
    }

    const params = new URLSearchParams(hash);
    return params.get("turnstileToken") || params.get("token");
  });
  const [downloadState, setDownloadState] = useState<"idle" | "starting" | "done" | "error">(
    "idle",
  );
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const formattedExpiresAt = formatDate(expiresAt);
  const displayUrl = useMemo(() => {
    if (kind === "download") {
      return downloadUrl;
    }

    if (kind === "upload") {
      return transferUrl;
    }

    return null;
  }, [downloadUrl, kind, transferUrl]);

  useEffect(() => {
    try {
      window.opener = null;
    } catch {
      // noop
    }
  }, []);

  useEffect(() => {
    if (kind !== "download" || !turnstileToken) {
      return;
    }

    history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  }, [kind, turnstileToken]);

  useEffect(() => {
    if (kind !== "drive") {
      return;
    }

    const timeout = window.setTimeout(() => {
      window.location.replace("/");
    }, 750);

    return () => window.clearTimeout(timeout);
  }, [kind]);

  const startDownload = useCallback(async () => {
    if (!downloadUrl || kind !== "download") {
      return;
    }

    try {
      setDownloadState("starting");
      setDownloadError(null);

      const tokenQuery = turnstileToken
        ? `?turnstileToken=${encodeURIComponent(turnstileToken)}`
        : "";
      const response = await fetch(`${downloadUrl}${tokenQuery}`, { cache: "no-store" });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(payload?.error || "Download fehlgeschlagen.");
      }

      const blob = await response.blob();
      const filename =
        filenameFromContentDisposition(response.headers.get("content-disposition")) ||
        "download";
      triggerDownload(blob, filename);
      setDownloadState("done");
    } catch (error) {
      setDownloadState("error");
      setDownloadError(error instanceof Error ? error.message : "Download fehlgeschlagen.");
    }
  }, [downloadUrl, kind, turnstileToken]);

  useEffect(() => {
    if (kind !== "download" || !downloadUrl || !autoDownload || downloadState !== "idle") {
      return;
    }

    const timeout = window.setTimeout(() => {
      void startDownload();
    }, 1400);

    return () => window.clearTimeout(timeout);
  }, [autoDownload, downloadState, downloadUrl, kind, startDownload]);

  async function handleCopy() {
    if (!displayUrl) return;

    await copyText(displayUrl);
    setCopied(true);

    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main id="main-content" className="landing-shell transfer-success-shell">
      <section className="transfer-success-card">
        <div className="transfer-success-badge">
          <span>Erfolg</span>
        </div>

        <div className="transfer-success-copy">
          <p className="eyebrow">
            {kind === "download" ? "Download" : kind === "drive" ? "Ablage" : "Transfer"}
          </p>
          <h1>
            {kind === "download"
              ? "Download vorbereitet"
              : kind === "drive"
                ? "Upload erfolgreich"
                : "Transfer erfolgreich erstellt"}
          </h1>
          <p className="hero-copy">
            {kind === "download"
              ? "Der Download wird in diesem Tab vorbereitet. Wenn du dafür einen neuen Tab geöffnet hast, dort erst das Captcha abschließen und den Tab danach schließen."
              : kind === "drive"
                ? "Die Dateien wurden in der Ablage gespeichert. Du kannst jetzt im offenen Tab weitermachen."
                : "Die Dateien sind bereit und der Link kann jetzt geteilt werden. Wenn du dafür einen neuen Tab geöffnet hast, dort erst das Captcha abschließen und den Tab danach schließen."}
          </p>
        </div>

        <div className="transfer-success-linkbox">
          <span className="transfer-success-label">
            {kind === "download"
              ? "Download-Link"
              : kind === "drive"
                ? "Ablage-Status"
                : "Transfer-Link"}
          </span>
          {displayUrl ? (
            <p className="transfer-success-link">{displayUrl}</p>
          ) : kind === "download" ? (
            <p className="transfer-success-link">Der Download läuft im Ursprungstab.</p>
          ) : kind === "drive" ? (
            <p className="transfer-success-link">
              {uploadCount && uploadCount > 1
                ? `${uploadCount} Dateien hochgeladen`
                : uploadName
                  ? `${uploadName} wurde hochgeladen`
                  : "Datei hochgeladen"}
            </p>
          ) : (
            <p className="transfer-success-placeholder">Kein Link übergeben.</p>
          )}
        </div>

        <div className="transfer-success-meta">
          {kind === "drive" ? (
            <>
              <span className="status-pill status-pill-accent">Ablage aktiv</span>
              {uploadCount ? <span className="status-pill">{uploadCount} Datei(en)</span> : null}
            </>
          ) : kind === "upload" ? (
            <>
              <span className="status-pill status-pill-accent">Öffentlich</span>
              <span className="status-pill">
                {passwordEnabled ? "Passwort aktiv" : "Ohne Passwort"}
              </span>
              {formattedExpiresAt ? <span className="status-pill">Gültig bis {formattedExpiresAt}</span> : null}
            </>
          ) : (
            <>
              <span className="status-pill status-pill-accent">
                {autoDownload ? "Automatischer Start aktiv" : "Manueller Start"}
              </span>
              {downloadState === "starting" ? <span className="status-pill">Startet...</span> : null}
              {downloadState === "done" ? <span className="status-pill">Fertig</span> : null}
              {downloadState === "error" ? <span className="status-pill">Fehler</span> : null}
            </>
          )}
        </div>

        {downloadError ? <p className="status status-error">{downloadError}</p> : null}

        <div className="actions-row transfer-success-actions">
          {displayUrl ? (
            <button className="secondary-button" type="button" onClick={() => void handleCopy()}>
              {copied ? "Kopiert" : "Link kopieren"}
            </button>
          ) : null}
          {kind === "download" && displayUrl ? (
            <button className="primary-button" type="button" onClick={() => void startDownload()}>
              Download starten
            </button>
          ) : null}
          {kind === "upload" && displayUrl ? (
            <Link className="primary-button" href={displayUrl}>
              Transfer öffnen
            </Link>
          ) : null}
          {kind === "drive" ? (
            <Link className="primary-button" href="/">
              Zur Ablage
            </Link>
          ) : null}
        </div>

        {kind !== "drive" ? (
          <p className="section-copy transfer-success-note">
            Der ursprüngliche Tab bleibt offen. Schließe den neuen Tab nach
            dem Captcha wieder.
          </p>
        ) : null}
      </section>
    </main>
  );
}
