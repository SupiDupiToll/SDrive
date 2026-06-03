import Link from "next/link";
import { SmartAdLink } from "@/components/smart-ad-link";

export default function LoginPage() {
  return (
    <main id="main-content" className="login-shell auth-shell">
      <section className="auth-window">
        <div className="auth-window-copy">
          <p className="eyebrow">SDrive Access</p>
          <h1>Anmelden und direkt in die Ablage.</h1>
          <p className="hero-copy">
            Ein klarer Login-Einstieg mit Fokus auf Dateien,{" "}
            <SmartAdLink href="https://omg10.com/4/11095934">
              Freigaben
            </SmartAdLink>{" "}
            und Bearbeitung.
          </p>

          <div className="auth-badges">
            <span className="status-pill status-pill-accent">Stack Auth</span>
            <span className="status-pill">Privater Zugriff</span>
            <span className="status-pill">Schnell startklar</span>
          </div>

          <div className="auth-steps">
            <article>
              <strong>1. Einloggen</strong>
              <span>Mit deinem bestehenden Stack-Konto anmelden.</span>
            </article>
            <article>
              <strong>2. Dateien öffnen</strong>
              <span>Nach dem Login landest du direkt im Drive.</span>
            </article>
            <article>
              <strong>3. Freigeben</strong>
              <span>Links und Editor-Rechte bleiben im Blick.</span>
            </article>
          </div>
        </div>

        <aside className="auth-window-panel">
          <div className="auth-panel-top">
            <div>
              <p className="eyebrow">Konto</p>
              <strong>Weiter zu Stack Auth</strong>
            </div>
            <span className="status-pill status-pill-accent">Secure</span>
          </div>

          <div className="auth-panel-card">
            <div className="drive-icon drive-icon-blue">S</div>
            <div>
              <strong>SDrive</strong>
              <p>Private Cloud-Ablage mit Viewer und Editor.</p>
            </div>
          </div>

          <div className="actions-row auth-actions">
            <Link className="primary-button" href="/handler/sign-in">
              Einloggen
            </Link>
            <Link className="secondary-button" href="/handler/sign-up">
              Registrieren
            </Link>
          </div>

          <p className="auth-footnote">
            Beim ersten Login wird dein Konto automatisch mit der App verknüpft.
          </p>
        </aside>
      </section>
    </main>
  );
}
