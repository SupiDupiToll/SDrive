"use client";

import { type ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTelegram } from "@/components/telegram-provider";
import { useMonetagTG } from "@/components/monetag-tg-provider";

type TelegramAdGateProps = {
  open: boolean;
  title: string;
  description: ReactNode;
  followupDescription?: ReactNode;
  followupLabel?: string;
  cancelLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export function TelegramAdGate({
  open,
  title,
  description,
  followupDescription,
  followupLabel = "Weiter",
  cancelLabel = "Zurück",
  onCancel,
  onConfirm,
}: TelegramAdGateProps) {
  const [stage, setStage] = useState<"ad" | "bonus" | "done">("ad");
  const [adBusy, setAdBusy] = useState(false);
  const [adError, setAdError] = useState(false);
  const { showInterstitial, showRewardedPopup } = useMonetagTG();
  const { hapticFeedback } = useTelegram();

  useEffect(() => {
    if (!open) {
      setStage("ad");
      setAdBusy(false);
      setAdError(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onCancel]);

  if (!open) return null;

  async function handleShowAd() {
    hapticFeedback.impact("medium");
    setAdBusy(true);
    setAdError(false);

    try {
      await showInterstitial();
      hapticFeedback.notification("success");
      setStage("bonus");
    } catch {
      setAdError(true);
    } finally {
      setAdBusy(false);
    }
  }

  async function handleShowBonus() {
    hapticFeedback.impact("light");
    setAdBusy(true);
    await showRewardedPopup().catch(() => {});
    setAdBusy(false);
    setStage("done");
  }

  function handleSkipBonus() {
    hapticFeedback.impact("light");
    setStage("done");
  }

  async function handleFinalConfirm() {
    hapticFeedback.impact("light");
    onConfirm();
  }

  const dialog = (
    <div className="gate-dialog" onClick={onCancel} role="presentation">
      <div
        className="gate-dialog-panel"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="gate-dialog-art" aria-hidden="true">
          <svg viewBox="0 0 320 180" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="18" y="18" width="284" height="144" rx="24" className="gate-dialog-art-shell" />
            <rect x="36" y="42" width="248" height="18" rx="9" className="gate-dialog-art-bar" />
            <rect x="36" y="72" width="118" height="66" rx="18" className="gate-dialog-art-card gate-dialog-art-card-left" />
            <rect x="164" y="72" width="120" height="66" rx="18" className="gate-dialog-art-card gate-dialog-art-card-right" />
            <path d="M150 92H170" className="gate-dialog-art-arrow" />
            <path d="M166 86L172 92L166 98" className="gate-dialog-art-arrow" />
            <circle cx="70" cy="103" r="14" className="gate-dialog-art-badge" />
            <path d="M63 103l5 5 10-11" className="gate-dialog-art-check" />
          </svg>
        </div>

        <p className="gate-dialog-eyebrow">Freischalten</p>
        <h2 className="gate-dialog-title">{title}</h2>

        {stage === "ad" ? (
          <>
            <div className="gate-dialog-copy">{description}</div>

            {adError ? (
              <p className="gate-dialog-error" role="alert">
                Werbung konnte nicht geladen werden. Versuche es erneut.
              </p>
            ) : null}

            <div className="gate-dialog-actions">
              <button className="secondary-button" onClick={onCancel} type="button">
                {cancelLabel}
              </button>
              <button
                className="primary-button"
                disabled={adBusy}
                onClick={handleShowAd}
                type="button"
              >
                {adBusy ? "Werbung wird geladen..." : "Werbung ansehen"}
              </button>
            </div>
          </>
        ) : stage === "bonus" ? (
          <>
            <div className="gate-dialog-copy">
              <p>Danke! Eine kurze Bonus-Werbung hilft uns zusätzlich.</p>
            </div>

            <div className="gate-dialog-actions">
              <button className="secondary-button" onClick={handleSkipBonus} type="button">
                Überspringen
              </button>
              <button
                className="primary-button"
                disabled={adBusy}
                onClick={handleShowBonus}
                type="button"
              >
                {adBusy ? "Wird geladen..." : "Bonus ansehen"}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="gate-dialog-copy">
              {followupDescription ?? (
                <>
                  <p>Vielen Dank für deine Unterstützung!</p>
                  <p>Klicke auf Weiter, um fortzufahren.</p>
                </>
              )}
            </div>

            <div className="gate-dialog-actions">
              <button className="primary-button" onClick={handleFinalConfirm} type="button">
                {followupLabel}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );

  return createPortal(dialog, document.body);
}
