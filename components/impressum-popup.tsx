"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";

const API_BASE = "https://impressum.sdtoll.de";
const COUNTDOWN_MS = 2000;

function fetchImpressumUrl(apiBase: string) {
  const url = new URL("/api/impressum/current", apiBase);
  url.searchParams.set("_", Date.now().toString());

  return fetch(url.toString(), { cache: "no-store" })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return response.json() as Promise<{ path?: string }>;
    })
    .then((data) => {
      if (!data.path) {
        throw new Error("Kein Pfad in der API-Antwort.");
      }

      return `${apiBase.replace(/\/$/, "")}${atob(data.path).trim()}`;
    });
}

type ImpressumPopupProps = {
  children?: ReactNode;
  className?: string;
};

export function ImpressumPopup({
  children = "Impressum",
  className,
}: ImpressumPopupProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [impressumUrl, setImpressumUrl] = useState<string | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [redirecting, setRedirecting] = useState(false);

  const triggerClassName = useMemo(() => {
    return className ? `impressum-trigger ${className}` : "impressum-trigger";
  }, [className]);

  useEffect(() => {
    if (!open || !impressumUrl) {
      return;
    }

    const startedAt = Date.now();
    const tick = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const nextRemaining = Math.max(
        0,
        Math.ceil((COUNTDOWN_MS - elapsed) / 1000),
      );

      setRemainingSeconds(nextRemaining);
    }, 250);

    const redirectTimer = window.setTimeout(() => {
      setRedirecting(true);
      window.location.href = impressumUrl;
    }, COUNTDOWN_MS);

    return () => {
      window.clearInterval(tick);
      window.clearTimeout(redirectTimer);
    };
  }, [impressumUrl, open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function openModal() {
    setOpen(true);
    setError(null);
    setLoading(true);
    setImpressumUrl(null);
    setRedirecting(false);
    setRemainingSeconds(Math.ceil(COUNTDOWN_MS / 1000));

    try {
      const url = await fetchImpressumUrl(API_BASE);
      setImpressumUrl(url);
    } catch (fetchError) {
      console.error("[impressum-popup]", fetchError);
      setError("Impressum konnte nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }

  function closeModal() {
    if (redirecting) {
      return;
    }

    setOpen(false);
    setLoading(false);
    setError(null);
    setImpressumUrl(null);
    setRemainingSeconds(0);
  }

  return (
    <>
      <button className={triggerClassName} onClick={() => void openModal()} type="button">
        {children}
      </button>

      {open ? (
        <div className="impressum-backdrop" onClick={closeModal} role="presentation">
          <div
            aria-modal="true"
            className="impressum-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <button
              aria-label="Schließen"
              className="impressum-close"
              disabled={redirecting}
              onClick={closeModal}
              type="button"
            >
              ×
            </button>

            <div className="impressum-eyebrow">Rechtliches</div>
            <h2 className="impressum-title">Impressum</h2>

            {loading ? (
              <button className="impressum-primary-button" disabled type="button">
                Laden...
              </button>
            ) : error ? (
              <div className="impressum-error" role="alert">
                {error}
              </div>
            ) : impressumUrl ? (
              <div className="impressum-countdown">
                <div className="impressum-countdown-label">
                  Du wirst in {remainingSeconds} s weitergeleitet
                </div>
                <div className="impressum-countdown-track" aria-hidden="true">
                  <span className="impressum-countdown-bar" />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
