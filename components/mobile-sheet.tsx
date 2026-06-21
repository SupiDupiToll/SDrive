"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useTelegram } from "@/components/telegram-provider";

type MobileSheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
};

export function MobileSheet({ open, onClose, title, children }: MobileSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const startY = useRef(0);
  const currentY = useRef(0);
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

  function handleTouchStart(event: React.TouchEvent) {
    startY.current = event.touches[0].clientY;
  }

  function handleTouchMove(event: React.TouchEvent) {
    const sheet = sheetRef.current;
    if (!sheet) return;
    currentY.current = event.touches[0].clientY - startY.current;
    if (currentY.current > 0) {
      sheet.style.transform = `translateY(${currentY.current}px)`;
    }
  }

  function handleTouchEnd() {
    const sheet = sheetRef.current;
    if (!sheet) return;
    sheet.style.transform = "";
    if (currentY.current > 100) {
      if (isInTelegram) hapticFeedback.impact("medium");
      onClose();
    }
    currentY.current = 0;
  }

  return (
    <>
      <div
        className={`mobile-sheet-backdrop${open ? " is-visible" : ""}`}
        onClick={() => {
          if (isInTelegram) hapticFeedback.impact("light");
          onClose();
        }}
        aria-hidden="true"
      />
      <div
        ref={sheetRef}
        className={`mobile-sheet${open ? " is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="mobile-sheet-handle" aria-hidden="true">
          <span />
        </div>
        <div className="mobile-sheet-header">
          <strong>{title}</strong>
          <button
            className="mobile-sheet-close"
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
        <div className="mobile-sheet-body">
          {children}
        </div>
      </div>
    </>
  );
}
