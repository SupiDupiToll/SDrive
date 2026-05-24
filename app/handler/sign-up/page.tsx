"use client";

import Link from "next/link";
import { SignUp, StackTheme } from "@stackframe/stack";

const stackTheme = {
  light: {
    background: "#f4f7fb",
    foreground: "#1f2430",
    card: "rgba(255, 255, 255, 0.96)",
    cardForeground: "#0f172a",
    popover: "#ffffff",
    popoverForeground: "#0f172a",
    primary: "#1a73e8",
    primaryForeground: "#ffffff",
    secondary: "rgba(255, 255, 255, 0.9)",
    secondaryForeground: "#0f172a",
    muted: "rgba(255, 255, 255, 0.9)",
    mutedForeground: "#637086",
    accent: "rgba(26, 115, 232, 0.12)",
    accentForeground: "#1558b0",
    destructive: "#d93025",
    destructiveForeground: "#ffffff",
    border: "rgba(27, 46, 84, 0.1)",
    input: "rgba(27, 46, 84, 0.1)",
    ring: "rgba(26, 115, 232, 0.18)",
  },
  dark: {
    background: "#f4f7fb",
    foreground: "#1f2430",
    card: "rgba(255, 255, 255, 0.96)",
    cardForeground: "#0f172a",
    popover: "#ffffff",
    popoverForeground: "#0f172a",
    primary: "#1a73e8",
    primaryForeground: "#ffffff",
    secondary: "rgba(255, 255, 255, 0.9)",
    secondaryForeground: "#0f172a",
    muted: "rgba(255, 255, 255, 0.9)",
    mutedForeground: "#637086",
    accent: "rgba(26, 115, 232, 0.12)",
    accentForeground: "#1558b0",
    destructive: "#d93025",
    destructiveForeground: "#ffffff",
    border: "rgba(27, 46, 84, 0.1)",
    input: "rgba(27, 46, 84, 0.1)",
    ring: "rgba(26, 115, 232, 0.18)",
  },
  radius: "18px",
};

export default function SignUpPage() {
  return (
    <main className="stack-auth-page auth-page-light">
      <div className="stack-auth-backdrop auth-backdrop-light" aria-hidden="true" />
      <section className="stack-auth-shell auth-shell-light">
        <div className="stack-auth-copy">
          <p className="eyebrow">SDrive Access</p>
          <h1>Konto anlegen und loslegen.</h1>
          <p>Dunkles Layout, klare Schritte, schneller Einstieg.</p>
        </div>

        <div className="stack-auth-card auth-card-light">
          <div className="stack-auth-card-head">
            <div>
              <p className="eyebrow">Registrierung</p>
              <strong>Stack Auth</strong>
            </div>
            <Link className="secondary-button stack-auth-link" href="/">
              Zur Startseite
            </Link>
          </div>

          <StackTheme theme={stackTheme}>
            <SignUp
              automaticRedirect
              firstTab="password"
              fullPage
            />
          </StackTheme>
        </div>
      </section>
    </main>
  );
}
