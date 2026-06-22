"use client";

import { useState } from "react";
import { TelegramAdGate } from "@/components/telegram-ad-gate";
import { CloudflareTurnstile } from "@/components/cloudflare-turnstile";

type TransferDownloadButtonProps = {
  href: string;
  siteKey: string | null;
};

export function TransferDownloadButton({
  href,
  siteKey,
}: TransferDownloadButtonProps) {
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);

  function buildSuccessUrl(downloadUrl: string) {
    const url = new URL("/transfer/success", window.location.origin);
    url.searchParams.set("kind", "download");
    url.searchParams.set("downloadUrl", downloadUrl);
    url.searchParams.set("auto", "1");
    return url.toString();
  }

  function openSuccessTab(downloadUrl: string, token: string | null) {
    const successUrl = token
      ? `${buildSuccessUrl(downloadUrl)}#turnstileToken=${encodeURIComponent(token)}`
      : buildSuccessUrl(downloadUrl);
    window.location.href = successUrl;
  }

  function triggerDownload(token: string) {
    openSuccessTab(href, token);
  }

  function startDownloadFlow() {
    setBusy(true);
    if (!siteKey) {
      window.location.href = buildSuccessUrl(href);
      setBusy(false);
      return;
    }
    setChallengeOpen(true);
  }

  return (
    <div className="transfer-download-control">
      <button
        className="primary-button"
        disabled={busy}
        type="button"
        onClick={() => {
          setGateOpen(true);
        }}
      >
        {busy ? "Prüfe..." : "Download freischalten"}
      </button>

      {challengeOpen && siteKey ? (
        <div className="transfer-download-challenge">
          <span className="transfer-download-challenge-label">
            Turnstile für den Download
          </span>
          <CloudflareTurnstile
            className="transfer-download-turnstile"
            onError={() => {
              setBusy(false);
              setChallengeOpen(false);
            }}
            onToken={(token) => {
              if (!token) return;
              setBusy(true);
              triggerDownload(token);
            }}
            siteKey={siteKey}
          />
          <button
            className="secondary-button"
            type="button"
            onClick={() => {
              setChallengeOpen(false);
              setBusy(false);
            }}
          >
            Abbrechen
          </button>
        </div>
      ) : null}

      <TelegramAdGate
        cancelLabel="Zurück"
        description={<p>Sieh dir kurz eine Werbung an, um den Download freizuschalten.</p>}
        followupLabel="Download starten"
        onCancel={() => setGateOpen(false)}
        onConfirm={() => {
          startDownloadFlow();
          setGateOpen(false);
        }}
        open={gateOpen}
        title="Download freischalten"
      />
    </div>
  );
}
