"use client";

import { type ReactNode, useState } from "react";
import { TelegramAdGate } from "@/components/telegram-ad-gate";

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

  return (
    <span className="smart-ad-link-wrap">
      <button
        aria-haspopup="dialog"
        className="smart-ad-link"
        onClick={() => setOpen(true)}
        type="button"
      >
        {children}
      </button>
      <span
        className="smart-ad-link-mark"
        aria-label={tooltip}
        role="img"
        tabIndex={0}
      >
        i
        <span className="smart-ad-link-tooltip" role="tooltip">
          {tooltip}
        </span>
      </span>

      <TelegramAdGate
        cancelLabel="Zurück"
        description={
          <>
            <p>
              Sieh dir kurz eine Werbung an, um den Service zu unterstützen.
            </p>
          </>
        }
        followupLabel="Weiter"
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          setOpen(false);
          window.location.href = href;
        }}
        open={open}
        title="Werbung freischalten"
      />
    </span>
  );
}
