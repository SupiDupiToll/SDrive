"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const EXIT_URL = "https://omg10.com/4/11086887";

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

type TransferSuccessViewProps = {
  autoDownload: boolean;
  downloadUrl: string | null;
  expiresAt: string | null;
  kind: "download" | "upload";
  passwordEnabled: boolean;
  transferUrl: string | null;
};

export function TransferSuccessView({
  autoDownload,
  downloadUrl,
  expiresAt,
  kind,
  passwordEnabled,
  transferUrl,
}: TransferSuccessViewProps) {
  const [copied, setCopied] = useState(false);
  const formattedExpiresAt = formatDate(expiresAt);
  const displayUrl = useMemo(() => {
    if (kind === "download") {
      return downloadUrl;
    }

    return transferUrl;
  }, [downloadUrl, kind, transferUrl]);

  useEffect(() => {
    try {
      window.opener = null;
    } catch {
      // noop
    }
  }, []);

  useEffect(() => {
    if (kind !== "download" || !downloadUrl || !autoDownload) {
      return;
    }

    const timeout = window.setTimeout(() => {
      window.location.assign(downloadUrl);
    }, 1400);

    return () => window.clearTimeout(timeout);
  }, [autoDownload, downloadUrl, kind]);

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
          <p className="eyebrow">{kind === "download" ? "Download" : "Transfer"}</p>
          <h1>
            {kind === "download"
              ? "Download vorbereitet"
              : "Transfer erfolgreich erstellt"}
          </h1>
          <p className="hero-copy">
            {kind === "download"
              ? "Der Download wird in diesem Tab vorbereitet. Das Originaltab wurde bereits weitergeleitet."
              : "Die Dateien sind bereit und der Link kann jetzt geteilt werden. Das Originaltab wurde bereits weitergeleitet."}
          </p>
        </div>

        <div className="transfer-success-linkbox">
          <span className="transfer-success-label">
            {kind === "download" ? "Download-Link" : "Transfer-Link"}
          </span>
          {displayUrl ? (
            <a className="transfer-success-link" href={displayUrl} rel="noreferrer" target="_blank">
              {displayUrl}
            </a>
          ) : (
            <p className="transfer-success-placeholder">Kein Link übergeben.</p>
          )}
        </div>

        <div className="transfer-success-meta">
          {kind === "upload" ? (
            <>
              <span className="status-pill status-pill-accent">Öffentlich</span>
              <span className="status-pill">
                {passwordEnabled ? "Passwort aktiv" : "Ohne Passwort"}
              </span>
              {formattedExpiresAt ? (
                <span className="status-pill">Gültig bis {formattedExpiresAt}</span>
              ) : null}
            </>
          ) : (
            <span className="status-pill status-pill-accent">
              {autoDownload ? "Automatischer Start aktiv" : "Manueller Start"}
            </span>
          )}
        </div>

        <div className="actions-row transfer-success-actions">
          {displayUrl ? (
            <button className="secondary-button" type="button" onClick={() => void handleCopy()}>
              {copied ? "Kopiert" : "Link kopieren"}
            </button>
          ) : null}
          {kind === "download" && displayUrl ? (
            <Link className="primary-button" href={displayUrl}>
              Download öffnen
            </Link>
          ) : null}
          {kind === "upload" && displayUrl ? (
            <Link className="primary-button" href={displayUrl}>
              Transfer öffnen
            </Link>
          ) : null}
        </div>

        <p className="section-copy transfer-success-note">
          {kind === "download"
            ? "Wenn der Download nicht automatisch startet, kannst du ihn hier manuell öffnen."
            : `Der vorherige Tab wurde auf ${EXIT_URL} weitergeleitet.`}
        </p>
      </section>
    </main>
  );
}
