"use client";

import { useRef, useState } from "react";
import { CloudflareTurnstile } from "@/components/cloudflare-turnstile";
import { isTelegram } from "@/lib/telegram";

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
  const successWindowRef = useRef<Window | null>(null);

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

    if (isTelegram()) {
      window.location.href = successUrl;
      return;
    }

    const successWindow = successWindowRef.current;

    if (successWindow && !successWindow.closed) {
      successWindow.location.href = successUrl;
      return;
    }

    window.open(successUrl, "_blank");
  }

  function triggerDownload(token: string) {
    openSuccessTab(href, token);
  }

  function startDownloadFlow() {
    setBusy(true);

    if (isTelegram()) {
      if (!siteKey) {
        window.location.href = buildSuccessUrl(href);
        setBusy(false);
        return;
      }
      setChallengeOpen(true);
      return;
    }

    successWindowRef.current = window.open("", "_blank");
    if (successWindowRef.current) {
      successWindowRef.current.document.write(
        '<!doctype html><title>Download</title><body style="margin:0;display:grid;place-items:center;min-height:100vh;font-family:Arial,sans-serif;background:#f6f8fc;color:#152644"><div style="padding:24px;text-align:center"><strong style="display:block;font-size:1.2rem;margin-bottom:8px">Download wird vorbereitet</strong><span>Bitte kurz warten.</span></div></body>',
      );
      successWindowRef.current.document.close();
    }

    if (!siteKey) {
      openSuccessTab(href, null);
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
        onClick={startDownloadFlow}
      >
        {busy ? "Prüfe..." : "Download starten"}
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
              if (
                successWindowRef.current &&
                !successWindowRef.current.closed
              ) {
                successWindowRef.current.close();
              }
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
              if (
                successWindowRef.current &&
                !successWindowRef.current.closed
              ) {
                successWindowRef.current.close();
              }
            }}
          >
            Abbrechen
          </button>
        </div>
      ) : null}
    </div>
  );
}
