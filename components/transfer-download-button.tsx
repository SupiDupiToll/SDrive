"use client";

import { useRef, useState } from "react";
import { ActionGateDialog } from "@/components/action-gate-dialog";
import { TelegramAdGate } from "@/components/telegram-ad-gate";
import { CloudflareTurnstile } from "@/components/cloudflare-turnstile";
import { useClickThroughGate } from "@/components/use-click-through-gate";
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
  const [gateOpen, setGateOpen] = useState(false);
  const { unlockUrl } = useClickThroughGate();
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

      {isTelegram() ? (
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
      ) : (
        <ActionGateDialog
          confirmLabel="Freischalten"
          confirmHref={unlockUrl}
          followupDescription={
            <>
              <p>Der Link ist geöffnet.</p>
              <p>Klicke auf Weiter, um den Download zu starten.</p>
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
            startDownloadFlow();
            setGateOpen(false);
          }}
          open={gateOpen}
          title="Download freischalten"
        />
      )}
    </div>
  );
}
