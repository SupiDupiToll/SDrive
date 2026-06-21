"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useTelegram } from "@/components/telegram-provider";

type MobileDrawerProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
};

export function MobileDrawer({ open, onClose, title, children }: MobileDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const { isInTelegram, hapticFeedback } = useTelegram();

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (isInTelegram) hapticFeedback.impact("light");
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, onClose, isInTelegram, hapticFeedback]);

  return (
    <>
      <div
        className={`mobile-drawer-backdrop${open ? " is-visible" : ""}`}
        onClick={() => {
          if (isInTelegram) hapticFeedback.impact("light");
          onClose();
        }}
        aria-hidden="true"
      />
      <div
        ref={drawerRef}
        className={`mobile-drawer${open ? " is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="mobile-drawer-header">
          <strong>{title}</strong>
          <button
            className="mobile-drawer-close"
            onClick={() => {
              if (isInTelegram) hapticFeedback.impact("light");
              onClose();
            }}
            type="button"
            aria-label="Schließen"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div className="mobile-drawer-body">
          {children}
        </div>
      </div>
    </>
  );
}
