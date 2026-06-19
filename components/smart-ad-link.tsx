"use client";

import { type ReactNode, useEffect, useId, useState } from "react";

type SmartAdLinkProps = {
  href: string;
  children: ReactNode;
  tooltip?: string;
};

export function SmartAdLink({
  href,
  children,
  tooltip = "Werbung",
}: SmartAdLinkProps) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        className="smart-ad-link"
        onClick={() => setOpen(true)}
        type="button"
      >
        {children}
      </button>

      {open ? (
        <div
          className="smart-ad-link-dialog"
          onClick={() => setOpen(false)}
          role="presentation"
        >
          <div
            aria-describedby={descriptionId}
            aria-labelledby={titleId}
            aria-modal="true"
            className="smart-ad-link-dialog-panel"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <p className="smart-ad-link-dialog-eyebrow">{tooltip}</p>
            <h2 className="smart-ad-link-dialog-title" id={titleId}>
              Externer Link
            </h2>
            <p className="smart-ad-link-dialog-copy" id={descriptionId}>
              Im neuen Tab kann ein Captcha erscheinen. Wenn das passiert, dort
              fertig machen, danach zur Website zurückkommen und den neuen Tab
              wieder schließen.
            </p>

            <div className="smart-ad-link-dialog-actions">
              <button
                className="secondary-button"
                onClick={() => setOpen(false)}
                type="button"
              >
                Abbrechen
              </button>
              <a
                className="primary-button"
                href={href}
                onClick={() => setOpen(false)}
                rel="sponsored noopener noreferrer"
                target="_blank"
              >
                Link in neuem Tab öffnen
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
