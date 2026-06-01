"use client";

import { useState } from "react";
import { CloudflareTurnstile } from "@/components/cloudflare-turnstile";

type TransferDownloadButtonProps = {
  href: string;
  siteKey: string | null;
  label?: string;
};

export function TransferDownloadButton({
  href,
  siteKey,
  label = "Download",
}: TransferDownloadButtonProps) {
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  function triggerDownload(token: string) {
    const url = new URL(href, window.location.origin);
    url.searchParams.set("turnstileToken", token);
    window.location.assign(url.toString());
  }

  return (
    <div className="transfer-download-control">
      <button
        className="primary-button"
        disabled={busy}
        type="button"
        onClick={() => {
          if (!siteKey) {
            window.location.assign(href);
            return;
          }

          setChallengeOpen(true);
        }}
      >
        {busy ? "Prüfe..." : label}
      </button>

      {challengeOpen && siteKey ? (
        <div className="transfer-download-challenge">
          <span className="transfer-download-challenge-label">Turnstile für den Download</span>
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
    </div>
  );
}
