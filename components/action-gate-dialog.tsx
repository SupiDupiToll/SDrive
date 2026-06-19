"use client";

import { type ReactNode, useEffect, useId } from "react";

type ActionGateDialogProps = {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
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
  cancelLabel = "Abbrechen",
  confirmBusyLabel,
  error,
  busy = false,
  onCancel,
  onConfirm,
}: ActionGateDialogProps) {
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

  return (
    <div className="gate-dialog" onClick={onCancel} role="presentation">
      <div
        aria-describedby={error ? `${descriptionId} ${errorId}` : descriptionId}
        aria-labelledby={titleId}
        aria-modal="true"
        className="gate-dialog-panel"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <p className="gate-dialog-eyebrow">Freischalten</p>
        <h2 className="gate-dialog-title" id={titleId}>
          {title}
        </h2>
        <div className="gate-dialog-copy" id={descriptionId}>
          {description}
        </div>
        {error ? (
          <p className="gate-dialog-error" id={errorId} role="alert">
            {error}
          </p>
        ) : null}

        <div className="gate-dialog-actions">
          <button className="secondary-button" onClick={onCancel} type="button">
            {cancelLabel}
          </button>
          <button
            className="primary-button"
            disabled={busy}
            onClick={() => void onConfirm()}
            type="button"
          >
            {busy ? confirmBusyLabel ?? "Arbeite..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
