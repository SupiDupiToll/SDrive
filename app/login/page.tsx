import Link from "next/link";

export default function LoginPage() {
  return (
    <main id="main-content" className="login-shell auth-shell">
      <section className="auth-window">
        <div className="auth-window-copy">
          <p className="eyebrow">SDrive</p>
          <h1>Anmelden.</h1>
          <p className="hero-copy">
            Einloggen und direkt in die Ablage. Dateien, Freigaben und
            Bearbeitung an einem Ort.
          </p>
        </div>

        <aside className="auth-window-panel">
          <div className="auth-panel-top">
            <div>
              <p className="eyebrow">Konto</p>
              <strong>Weiter zu Stack Auth</strong>
            </div>
          </div>

          <div className="auth-panel-card">
            <div className="drive-icon drive-icon-blue">S</div>
            <div>
              <strong>SDrive</strong>
              <p>Verschluesselte Cloud-Ablage mit Viewer und Editor.</p>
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
            Beim ersten Login wird dein Konto automatisch mit der App verknuepft.
          </p>
        </aside>
      </section>
    </main>
  );
}
