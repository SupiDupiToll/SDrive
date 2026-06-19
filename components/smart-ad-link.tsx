"use client";

import { type ReactNode, useState } from "react";
import { ActionGateDialog } from "@/components/action-gate-dialog";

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
        aria-expanded={open}
        aria-haspopup="dialog"
        className="smart-ad-link"
        onClick={() => setOpen(true)}
        type="button"
      >
        {children}
      </button>
      <span className="smart-ad-link-mark" aria-label={tooltip} role="img" tabIndex={0}>
        i
        <span className="smart-ad-link-tooltip" role="tooltip">
          {tooltip}
        </span>
      </span>
      <ActionGateDialog
        confirmLabel="Link öffnen"
        confirmHref={href}
        followupDescription={
          <>
            <p>Der Link ist in einem neuen Tab offen.</p>
            <p>Wenn du dort fertig bist, klicke hier auf Weiter.</p>
          </>
        }
        followupLabel="Weiter"
        description={
          <>
            <p>
              Der Link öffnet sich in einem neuen Tab oder Popup-Fenster.
              Falls dort ein Captcha kommt, dort lösen und danach wieder zu
              dieser Website zurückkommen.
            </p>
            <p>Das Popup bleibt hier offen, bis du auf Weiter klickst.</p>
          </>
        }
        onCancel={() => setOpen(false)}
        onConfirm={() => setOpen(false)}
        open={open}
        title="Externer Link"
      />
    </span>
  );
}
