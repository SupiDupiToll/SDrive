"use client";

import { useRef, useState } from "react";
import { ActionGateDialog } from "@/components/action-gate-dialog";
import { CloudflareTurnstile } from "@/components/cloudflare-turnstile";
import { useClickThroughGate } from "@/components/use-click-through-gate";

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
  const {
    rememberUnlocked,
    resetUnlocked: resetDownloadUnlocked,
    unlocked: downloadUnlocked,
  } = useClickThroughGate();
  const successWindowRef = useRef<Window | null>(null);

  function buildSuccessUrl(downloadUrl: string) {
    const url = new URL("/transfer/success", window.location.origin);
    url.searchParams.set("kind", "download");
    url.searchParams.set("downloadUrl", downloadUrl);
    url.searchParams.set("auto", "1");
    return url.toString();
  }

  function openSuccessTab(downloadUrl: string, token: string | null) {
    const successWindow = successWindowRef.current;
    const successUrl = token
      ? `${buildSuccessUrl(downloadUrl)}#turnstileToken=${encodeURIComponent(token)}`
      : buildSuccessUrl(downloadUrl);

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
    successWindowRef.current = window.open("", "_blank");
    if (successWindowRef.current) {
      successWindowRef.current.document.write(
        "<!doctype html><title>Download</title><body style=\"margin:0;display:grid;place-items:center;min-height:100vh;font-family:Arial,sans-serif;background:#f6f8fc;color:#152644\"><div style=\"padding:24px;text-align:center\"><strong style=\"display:block;font-size:1.2rem;margin-bottom:8px\">Download wird vorbereitet</strong><span>Bitte kurz warten.</span></div></body>",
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
        onClick={() => {
          if (downloadUnlocked) {
            resetDownloadUnlocked();
            startDownloadFlow();
            return;
          }

          setGateOpen(true);
        }}
      >
        {busy ? "Prüfe..." : "Download freischalten"}
      </button>

      {challengeOpen && siteKey ? (
        <div className="transfer-download-challenge">
          <span className="transfer-download-challenge-label">Turnstile für den Download</span>
          <CloudflareTurnstile
            className="transfer-download-turnstile"
            onError={() => {
              setBusy(false);
              setChallengeOpen(false);
              if (successWindowRef.current && !successWindowRef.current.closed) {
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
              if (successWindowRef.current && !successWindowRef.current.closed) {
                successWindowRef.current.close();
              }
            }}
          >
            Abbrechen
          </button>
        </div>
      ) : null}

      <ActionGateDialog
        confirmLabel="Freischalten"
        description={
          <>
            <p>
              Der Link öffnet sich in einem neuen Tab oder Popup-Fenster.
              Falls dort ein Captcha erscheint, bitte lösen und danach wieder
              hierher zurückkommen.
            </p>
            <p>Der Tab öffnet sich sofort nach dem Klick.</p>
          </>
        }
        onCancel={() => setGateOpen(false)}
        onConfirm={() => {
          window.open("https://omg10.com/4/11095934", "_blank", "noopener,noreferrer");
          rememberUnlocked();
          setGateOpen(false);
        }}
        open={gateOpen}
        title="Download freischalten"
      />
    </div>
  );
}
