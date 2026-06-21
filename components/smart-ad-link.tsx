"use client";

import { type ReactNode, useState } from "react";
import { ActionGateDialog } from "@/components/action-gate-dialog";
import { TelegramAdGate } from "@/components/telegram-ad-gate";
import { useTelegram } from "@/components/telegram-provider";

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
  const { isInTelegram } = useTelegram();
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

      {isInTelegram ? (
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
            window.open(href, "_blank", "noopener,noreferrer");
          }}
          open={open}
          title="Werbung freischalten"
        />
      ) : (
        <ActionGateDialog
          confirmLabel="Link öffnen"
          confirmHref={href}
          followupDescription={
            <>
              <p>Der Link ist jetzt geöffnet.</p>
              <p>Wenn du dort fertig bist, klicke auf Weiter.</p>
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
          onCancel={() => setOpen(false)}
          onConfirm={() => setOpen(false)}
          open={open}
          title="Externer Link"
        />
      )}
    </span>
  );
}
