"use client";

import { createPortal } from "react-dom";
import { type ReactNode, useEffect, useId, useState } from "react";

type ActionGateDialogProps = {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  confirmHref?: string;
  followupTitle?: string;
  followupDescription?: ReactNode;
  followupLabel?: string;
  cancelLabel?: string;
  confirmBusyLabel?: string;
  error?: string | null;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
};

export function ActionGateDialog({
  open,
  title,
  description,
  confirmLabel,
  confirmHref,
  followupTitle,
  followupDescription,
  followupLabel = "Weiter",
  cancelLabel = "Zurück",
  confirmBusyLabel,
  error,
  busy = false,
  onCancel,
  onConfirm,
}: ActionGateDialogProps) {
  const [stage, setStage] = useState<"link" | "followup">("link");
  const titleId = useId();
  const descriptionId = useId();
  const errorId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCancel();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onCancel]);

  if (!open) {
    return null;
  }

  const isFollowup = Boolean(confirmHref) && stage === "followup";
  const panelTitle = isFollowup ? followupTitle ?? title : title;
  const panelDescription = isFollowup
    ? followupDescription ?? (
        <>
          <p>Der Link ist geöffnet.</p>
          <p>Wenn du dort fertig bist, klicke auf Weiter.</p>
        </>
      )
    : description;

  function handleCancel() {
    setStage("link");
    onCancel();
  }

  function handleConfirm() {
    setStage("link");
    void onConfirm();
  }

  const dialog = (
    <div className="gate-dialog" onClick={handleCancel} role="presentation">
      <div
        aria-describedby={error ? `${descriptionId} ${errorId}` : descriptionId}
        aria-labelledby={titleId}
        aria-modal="true"
        className="gate-dialog-panel"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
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
        <h2 className="gate-dialog-title" id={titleId}>
          {panelTitle}
        </h2>
        <div className="gate-dialog-copy" id={descriptionId}>
          {panelDescription}
        </div>
        {error ? (
          <p className="gate-dialog-error" id={errorId} role="alert">
            {error}
          </p>
        ) : null}

        <div className="gate-dialog-actions">
          <button className="secondary-button" onClick={handleCancel} type="button">
            {cancelLabel}
          </button>
          {confirmHref && !isFollowup ? (
            <a
              className="primary-button"
              aria-disabled={busy}
              href={busy ? undefined : confirmHref}
              onClick={(event) => {
                if (busy) {
                  event.preventDefault();
                  return;
                }

                setStage("followup");
              }}
              rel="noopener noreferrer"
              target="_blank"
            >
              {busy ? confirmBusyLabel ?? "Arbeite..." : confirmLabel}
            </a>
          ) : (
            <button
              className="primary-button"
              disabled={busy}
              onClick={handleConfirm}
              type="button"
            >
              {busy ? confirmBusyLabel ?? "Arbeite..." : isFollowup ? followupLabel : confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(dialog, document.body);
}
