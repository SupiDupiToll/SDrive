"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTelegram } from "@/components/telegram-provider";

type NavItem = {
  label: string;
  href?: string;
  icon: string;
  action?: () => void;
  requiresAuth?: boolean;
};

export function MobileNav({
  onUpload,
  onMenuToggle,
  isMenuOpen,
}: {
  onUpload: () => void;
  onMenuToggle: () => void;
  isMenuOpen: boolean;
}) {
  const pathname = usePathname();
  const { isInTelegram, hapticFeedback } = useTelegram();

  function handleClick(label: string) {
    if (isInTelegram) {
      hapticFeedback.impact("light");
    }
  }

  return (
    <nav className="mobile-nav" aria-label="Mobile Navigation">
      <div className="mobile-nav-inner">
        <Link
          className={`mobile-nav-item${pathname === "/" ? " is-active" : ""}`}
          href="/"
          onClick={() => handleClick("Ablage")}
        >
          <span className="mobile-nav-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
          </span>
          <span className="mobile-nav-label">Ablage</span>
        </Link>

        <button
          className={`mobile-nav-item${isMenuOpen ? " is-active" : ""}`}
          onClick={() => {
            handleClick("Menü");
            onMenuToggle();
          }}
          type="button"
        >
          <span className="mobile-nav-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {isMenuOpen ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </>
              ) : (
                <>
                  <line x1="3" y1="6" x2="21" y2="6"/>
                  <line x1="3" y1="12" x2="21" y2="12"/>
                  <line x1="3" y1="18" x2="21" y2="18"/>
                </>
              )}
            </svg>
          </span>
          <span className="mobile-nav-label">{isMenuOpen ? "Schließen" : "Menü"}</span>
        </button>

        <button
          className="mobile-nav-item mobile-nav-item-primary"
          onClick={() => {
            handleClick("Upload");
            onUpload();
          }}
          type="button"
        >
          <span className="mobile-nav-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
          </span>
          <span className="mobile-nav-label">Upload</span>
        </button>

        <Link
          className={`mobile-nav-item${pathname.startsWith("/transfer") ? " is-active" : ""}`}
          href="/transfer"
          onClick={() => handleClick("Senden")}
        >
          <span className="mobile-nav-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/>
              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </span>
          <span className="mobile-nav-label">Senden</span>
        </Link>

        <Link
          className={`mobile-nav-item${pathname === "/account" ? " is-active" : ""}`}
          href="/account"
          onClick={() => handleClick("Konto")}
        >
          <span className="mobile-nav-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          </span>
          <span className="mobile-nav-label">Konto</span>
        </Link>
      </div>
    </nav>
  );
}
